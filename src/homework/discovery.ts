/**
 * The Discovery Museum (both children), grown from the Discovery Table.
 * Curio the guide shows each child round galleries of exhibits; every exhibit
 * has six stages: Meet, Explore (picture cards and real photos), Investigate,
 * Experiment, Create and Discover (the quiz). Finished exhibits, and what the
 * child made, go on show in My Museum.
 * Ezra hears every card read aloud and answers with pictures. Ebony-Rose
 * reads at her level, taps key words to see what they mean, and sees where
 * the facts came from (as text, never links). Passing the quiz fills the
 * object with gold and earns its sticker; after three weeks it asks for a
 * quick quiz again, so the facts come back.
 */
import { sfx } from '../core/audio';
import { progressFor, settingsFor, touchProgress, type Child, type Ticket } from '../family/family';
import { DISCOVERY_PACKS } from '../discovery/packs';
import type { CardText, DiscoveryPack, OlderQ, YoungQ } from '../discovery/types';
import { button, h, iconEl } from '../ui/dom';
import { ACTIVITY_ICONS } from './activities';
import { countAnswer, countRound, endCard, shell, shuffled } from './practice';
import { speak } from './speech';
import { exhibitFor, GALLERIES, STAGE_ABOUT, STAGE_NAMES, STAGES, type Stage } from '../discovery/exhibits';
import { DESIGNS } from '../discovery/designs';
import { photosFor } from '../discovery/photos';
import { CURIO } from './museum/curio';
import { create, experiment, investigate, orderStrip, type StageCtx } from './museum/stages';
import { orderSteps } from '../discovery/exhibits';
import { htmlEl } from '../ui/dom';
import { emptyGarden } from './museum/growGarden';
import { openGardenRoom } from './museum/garden3d';
import { WATER_CAN } from './museum/gardenRoomArt';
import { getSave } from '../core/state';

const REVIEW_DAYS = 21;
const NEW_DAYS = 21;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const daysSince = (iso: string, now = new Date()) => Math.floor((new Date(dayKey(now)).getTime() - new Date(iso).getTime()) / 864e5);

/** The packs on this child's table (a grown-up can take any off). */
export function packsFor(c: Child): DiscoveryPack[] {
  const hidden = new Set(settingsFor(c.key).discoveryHidden ?? []);
  return DISCOVERY_PACKS.filter((p) => !hidden.has(p.id));
}

export type PackState = 'new' | 'open' | 'gold' | 'review';
export function packState(c: Child, p: DiscoveryPack, now = new Date()): PackState {
  const d = progressFor(c.key).discovery?.[p.id];
  if (d?.passed) return daysSince(d.passed, now) >= REVIEW_DAYS ? 'review' : 'gold';
  if (!d?.opened && daysSince(p.added, now) < NEW_DAYS) return 'new';
  return 'open';
}

/** What a quiz needs to fill the object with gold: all but one right. */
export const passMark = (total: number) => Math.max(1, total - 1);

export function openDiscovery(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  const c = o.child;
  const young = c.track === 'rocket';
  const r = o.rng ?? Math.random;
  let ticket: Ticket | null = null;
  let closed = false;
  let offKeys: (() => void) | null = null;
  let onArrow: ((dir: -1 | 1) => void) | null = null;
  const s = shell(parent, { title: 'Discovery Museum', icon: ACTIVITY_ICONS.discover, colour: '#2EC4B6', cls: 'discovery', young, onClose: () => leave() });
  const leave = () => { if (closed) return; closed = true; closeGarden?.(); offKeys?.(); window.removeEventListener('keydown', onKey); s.close(); o.onClose({ ticket }); };
  const clearPips = () => s.head.querySelector('.hw-pips')?.remove();

  // ---------------------------------------------------------------- the museum hall
  let view: 'hall' | 'exhibit' | 'stage' | 'mine' | 'garden' = 'hall';
  let here: DiscoveryPack | null = null;
  const rec = (p: DiscoveryPack) => (progressFor(c.key).discovery![p.id] ??= { best: 0 });
  /** The stages this pack has: all six with an exhibit, or Meet, Explore and Discover. */
  const stagesOf = (p: DiscoveryPack): Stage[] => (exhibitFor(p.id) ? [...STAGES] : ['meet', 'explore', 'discover']);
  const stageDone = (p: DiscoveryPack, st: Stage) => !!rec(p).stages?.[st] || (st === 'discover' && !!rec(p).passed);
  const stageOpen = (p: DiscoveryPack, k: number) => k === 0 || !!rec(p).passed || stageDone(p, stagesOf(p)[k - 1]);
  const doneCount = (p: DiscoveryPack) => stagesOf(p).filter((st) => stageDone(p, st)).length;
  const curioBubble = (text: string) => h('div', { class: 'mu-crew' }, htmlEl(CURIO), h('div', { class: 'nr-bubble mu-bubble', role: 'status' }, text));

  function hall() {
    offKeys?.(); offKeys = null; onArrow = null; clearPips(); view = 'hall'; here = null;
    const packs = packsFor(c);
    const caseBtn = (p: DiscoveryPack) => {
      const st = packState(c, p);
      const n = doneCount(p), total = stagesOf(p).length;
      const b = h('button', { class: `mu-case disc-obj ${st}`, type: 'button', 'data-pack': p.id, style: `--c:${p.colour}`, 'aria-label': `${p.title}${st === 'gold' ? ', done' : st === 'new' ? ', new' : st === 'review' ? ', quiz again' : `, ${n} of ${total} stages`}` },
        h('span', { class: 'disc-obj-pic', html: p.icon }),
        h('b', {}, p.title),
        h('span', { class: 'mu-dots', 'aria-hidden': 'true' }, ...stagesOf(p).map((x) => h('i', { class: stageDone(p, x) ? 'on' : '' }))),
        st === 'new' ? h('i', { class: 'disc-badge new' }, 'New') : st === 'review' ? h('i', { class: 'disc-badge review' }, 'Quiz again') : null);
      b.addEventListener('click', () => { sfx('tap'); openPack(p); });
      return b;
    };
    const placed = new Set<string>();
    const rooms = GALLERIES.map((g) => {
      const mine = packs.filter((p) => exhibitFor(p.id)?.gallery === g.id);
      mine.forEach((p) => placed.add(p.id));
      const extraBtn = g.id === 'plants' ? gardenBtn() : null;
      return mine.length || extraBtn ? h('section', { class: 'mu-gallery', style: `--g:${g.colour}` }, h('h3', {}, young ? g.young : g.older), h('div', { class: 'mu-cases' }, ...mine.map(caseBtn), extraBtn)) : null;
    }).filter(Boolean) as HTMLElement[];
    const extra = packs.filter((p) => !placed.has(p.id));
    if (extra.length) rooms.push(h('section', { class: 'mu-gallery', style: '--g:#8B5CF6' }, h('h3', {}, 'New Arrivals'), h('div', { class: 'mu-cases' }, ...extra.map(caseBtn))));
    const golds = packs.filter((p) => ['gold', 'review'].includes(packState(c, p))).length;
    const line = !packs.length ? 'The museum is closed today. A grown-up can open the exhibits.'
      : young ? 'Welcome to the museum! Tap something to visit it.' : `Welcome to the Discovery Museum! Pick an exhibit to visit. (${golds} of ${packs.length} finished)`;
    const mineBtn = h('button', { class: 'mu-mine-btn', type: 'button', 'aria-label': 'My Museum' }, iconEl('star'), h('b', {}, 'My Museum'));
    mineBtn.addEventListener('click', () => { sfx('tap'); myMuseum(); });
    s.main.replaceChildren(h('div', { class: 'mu-hall' }, h('div', { class: 'mu-galleries' }, ...rooms), h('div', { class: 'mu-foot' }, curioBubble(line), mineBtn)));
    s.setAgain(() => void speak(line));
    void speak(line);
    const all = [...s.main.querySelectorAll<HTMLElement>('.mu-case')];
    (all.find((b) => b.classList.contains('new')) ?? all.find((b) => !b.classList.contains('gold')) ?? all[0])?.focus();
  }
  const table = hall;

  // ---------------------------------------------------------------- My Garden (seeds that grow in real time)
  // My Garden has moved to Brick Town (a plot next to each child's house). The
  // museum keeps a little sign saying where it went; the garden room itself is
  // only opened here by the tests.
  function gardenBtn() {
    const line = young ? 'My Garden has moved to Brick Town! It is next to your house.' : 'My Garden has moved to Brick Town: look for it next to your house. Your plants came too!';
    const b = h('button', { class: 'mu-case disc-obj mg-door', type: 'button', style: '--c:#5DB143', 'aria-label': line },
      h('span', { class: 'disc-obj-pic', html: WATER_CAN }), h('b', {}, 'My Garden'), h('small', {}, 'Now in Brick Town'));
    b.addEventListener('click', () => { sfx('tap'); void speak(line); });
    return b;
  }
  let closeGarden: (() => void) | null = null;
  function myGardenPage() {
    offKeys?.(); offKeys = null; onArrow = null; clearPips(); view = 'garden'; here = null;
    // The child's own Brick Town animal walks round the garden
    const pl = getSave().players.find((x) => x.child === c.key);
    closeGarden = openGardenRoom({
      parent: s.box, young, garden: () => (progressFor(c.key).myGarden ??= emptyGarden()),
      look: pl ? { animal: pl.animal, colour: pl.colour } : { animal: c.animal, colour: c.colour },
      save: () => touchProgress(c.key), say: (t) => void speak(t),
      onClose: () => { closeGarden = null; hall(); },
    });
  }

  // ---------------------------------------------------------------- an exhibit
  function exhibitPage(p: DiscoveryPack, focus?: Stage) {
    offKeys?.(); offKeys = null; onArrow = null; clearPips(); view = 'exhibit'; here = p;
    const e = exhibitFor(p.id);
    const list = stagesOf(p);
    const next = list.find((st) => !stageDone(p, st));
    const photo = photosFor(p.id)[0];
    const rows = list.map((st, k) => {
      const open = stageOpen(p, k), done = stageDone(p, st);
      const about = young ? STAGE_ABOUT[st].young : STAGE_ABOUT[st].older;
      const b = h('button', { class: `nr-mission mu-step ${done ? 'ticked' : ''} ${st === next ? 'next' : ''} ${open ? '' : 'locked'}`, type: 'button', 'data-stage': st, 'aria-label': `${k + 1}. ${STAGE_NAMES[st]}${done ? ', done' : open ? '' : ', locked'}` },
        h('span', { class: 'mu-step-n' }, done ? iconEl('tick') : String(k + 1)), h('span', { class: 'nr-mission-words' }, h('b', {}, STAGE_NAMES[st]), h('small', {}, about)));
      b.addEventListener('click', () => {
        sfx('tap');
        if (!open) { void speak(young ? "Let's do the one before first!" : `Finish ${STAGE_NAMES[list[k - 1]]} first.`); return; }
        runStage(p, st);
      });
      return b;
    });
    const say = next ? (young ? `Let's ${next === 'meet' ? 'say hello' : `do ${STAGE_NAMES[next]}`}!` : `Next: ${STAGE_NAMES[next]}. ${STAGE_ABOUT[next].older}.`) : (young ? 'You did it all! Well done!' : `You've finished this exhibit: ${p.title}. It's on show in My Museum.`);
    const back = button({ icon: 'back', label: 'Museum', colour: 'white', onClick: () => hall() });
    s.main.replaceChildren(h('div', { class: 'mu-exhibit nr-planet-main', style: `--c:${p.colour}` },
      h('div', { class: 'mu-ex-left' },
        photo ? h('figure', { class: 'mu-photo' }, h('img', { src: photo.src, alt: photo.alt })) : h('div', { class: 'mu-ex-icon', html: p.icon }),
        h('h2', {}, p.title),
        e ? h('small', { class: 'nr-about' }, young ? GALLERIES.find((g) => g.id === e.gallery)!.young : GALLERIES.find((g) => g.id === e.gallery)!.older) : null,
        curioBubble(say), back),
      h('div', { class: 'nr-missions mu-steps' }, ...rows)));
    s.setAgain(() => void speak(say));
    void speak(say);
    (rows[list.indexOf(focus ?? next ?? 'discover')] ?? rows[0]).focus();
  }

  function markStage(p: DiscoveryPack, st: Stage, made?: number[]) {
    const d = rec(p);
    (d.stages ??= {})[st] = d.stages[st] ?? dayKey();
    if (made) d.made = made;
    touchProgress(c.key);
  }
  /** After a stage: back to the exhibit, with the next stage ready. */
  function stageDoneThen(p: DiscoveryPack, st: Stage, made?: number[]) {
    markStage(p, st, made);
    const list = stagesOf(p);
    exhibitPage(p, list[list.indexOf(st) + 1]);
  }

  function runStage(p: DiscoveryPack, st: Stage) {
    view = 'stage'; here = p; onArrow = null; clearPips();
    const e = exhibitFor(p.id);
    const ctx: StageCtx = {
      s, young, r,
      say: (t) => void speak(t),
      answered: (first, secs) => { const tk = countAnswer(c, first, secs, 'discover'); if (tk) { ticket = tk; s.toast('You earned a train ticket!'); sfx('cheer'); } },
      done: (made) => stageDoneThen(p, st, made),
    };
    if (st === 'meet') return meet(p);
    if (st === 'explore') return card(p, 0);
    if (st === 'discover') return quiz(p);
    if (!e) return exhibitPage(p);
    if (st === 'investigate') return investigate(ctx, e);
    if (st === 'experiment') return experiment(ctx, e);
    if (st === 'create') return create(ctx, e);
  }

  function meet(p: DiscoveryPack) {
    const e = exhibitFor(p.id);
    const text = e ? (young ? e.meet.young : e.meet.older) : young ? `Hello! I'm Curio. Let's find out about ${p.title.toLowerCase()}!` : `Welcome! I'm Curio, your guide. Let's find out about ${p.title.toLowerCase()}.`;
    const photo = photosFor(p.id)[0];
    const go = button({ icon: 'play', label: "Let's explore!", colour: 'green', big: true, onClick: () => stageDoneThen(p, 'meet') });
    s.main.replaceChildren(h('div', { class: 'mu-stage mu-meet', style: `--c:${p.colour}` },
      photo ? h('figure', { class: 'mu-photo big' }, h('img', { src: photo.src, alt: photo.alt }), h('figcaption', {}, young ? '' : photo.caption)) : h('div', { class: 'mu-ex-icon big', html: p.icon }),
      h('div', { class: 'mu-meet-words' }, h('h2', {}, p.title), curioBubble(text), h('div', { class: 'row' }, go))));
    s.setAgain(() => void speak(text));
    void speak(text);
    go.focus();
  }

  // ---------------------------------------------------------------- real photos (after the cards)
  function photos(p: DiscoveryPack, k = 0) {
    clearPips();
    const list = photosFor(p.id);
    const ph = list[k];
    const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => (k === 0 ? card(p, p.cards.length - 1) : photos(p, k - 1)) });
    const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => (k < list.length - 1 ? photos(p, k + 1) : tryIt(p)) });
    s.main.replaceChildren(h('div', { class: `disc-card mu-photo-card ${young ? 'young' : ''}`, style: `--c:${p.colour}` },
      h('figure', { class: 'mu-photo big' }, h('img', { src: ph.src, alt: ph.alt })),
      h('div', { class: 'disc-words' },
        h('h2', {}, young ? 'A real photo!' : 'Real photo'),
        h('p', {}, young ? ph.young : ph.caption),
        young ? null : h('p', { class: 'mu-credit' }, `Photo: ${ph.credit}. ${ph.licence}.`),
        h('div', { class: 'fr-count' }, `Photo ${k + 1} of ${list.length}`),
        h('div', { class: 'row' }, prev, button({ icon: 'soundOn', aria: 'Read it to me', colour: 'blue', big: true, onClick: () => void speak(young ? ph.young : ph.caption) }), next))));
    s.setAgain(() => void speak(young ? ph.young : ph.caption));
    onArrow = (dir) => (dir > 0 ? next.click() : prev.click());
    void speak(young ? ph.young : 'Here is a real photo.');
    next.focus();
  }

  // ---------------------------------------------------------------- My Museum
  function myMuseum() {
    offKeys?.(); offKeys = null; onArrow = null; clearPips(); view = 'mine';
    const packs = packsFor(c).filter((p) => rec(p).passed || rec(p).stages?.create);
    const frames = packs.map((p) => {
      const e = exhibitFor(p.id);
      const d = rec(p);
      let made: HTMLElement | null = null;
      if (e && d.stages?.create) {
        const cr = e.create;
        made = cr.kind === 'design' ? h('div', { class: 'mu-design-preview', html: DESIGNS[cr.design].draw(d.made ?? []) })
          : cr.kind === 'order' ? orderStrip(orderSteps(cr, young))
            : h('div', { class: 'mu-mine-sorted' }, ...cr.bins.map((label) => h('small', {}, label)));
      }
      const b = h('button', { class: 'mu-frame', type: 'button', style: `--c:${p.colour}`, 'aria-label': `${p.title}${d.passed ? ', sticker earned' : ''}${e && d.stages?.create ? `, with ${e.create.title}` : ''}` },
        made ?? h('span', { class: 'disc-obj-pic', html: p.icon }),
        h('b', {}, e && d.stages?.create ? e.create.title : p.title),
        d.passed ? h('span', { class: 'mu-frame-sticker', html: p.icon, title: `${p.title} sticker` }) : null);
      b.addEventListener('click', () => { sfx('tap'); exhibitPage(p); });
      return b;
    });
    const line = packs.length ? (young ? 'Look at your museum! You made all this!' : `My Museum: ${packs.length} ${packs.length === 1 ? 'exhibit' : 'exhibits'} on show. Tap one to visit it again.`)
      : (young ? 'Your museum is empty. Make something to put in it!' : 'My Museum is empty for now. Finish Create, or the quiz, in any exhibit to put it on show.');
    const back = button({ icon: 'back', label: 'Museum', colour: 'white', onClick: () => hall() });
    s.main.replaceChildren(h('div', { class: 'mu-mine' }, h('h2', {}, 'My Museum'), h('div', { class: 'mu-frames' }, ...frames), h('div', { class: 'mu-foot' }, curioBubble(line), back)));
    s.setAgain(() => void speak(line));
    void speak(line);
    (frames[0] ?? back).focus();
  }

  function openPack(p: DiscoveryPack) {
    const d = rec(p);
    if (!d.opened) { d.opened = dayKey(); touchProgress(c.key); }
    // Coming back for a review goes straight to the quiz
    if (packState(c, p) === 'review') { here = p; view = 'stage'; void speak(young ? `Do you remember ${p.title}? Let's do the quiz!` : `Time for a quick ${p.title} quiz. How much do you remember?`); quiz(p); return; }
    exhibitPage(p);
  }

  // ---------------------------------------------------------------- cards
  const sayCard = (t: CardText) => `${t.title}. ${t.text.map((x) => x.replace(/\*\*/g, '')).join(' ')} Wow! ${t.wow}`;

  function richText(line: string, words: Record<string, string> | undefined, meaning: HTMLElement): HTMLElement {
    const p = h('p', {});
    line.split(/(\*\*.+?\*\*)/).forEach((bit) => {
      const m = bit.match(/^\*\*(.+)\*\*$/);
      if (!m) { if (bit) p.append(bit); return; }
      const w = m[1];
      const b = h('button', { class: 'disc-key', type: 'button', 'aria-label': `What does ${w} mean?` }, w);
      b.addEventListener('click', () => {
        sfx('tap');
        meaning.replaceChildren(h('b', {}, w), `: ${words?.[w] ?? ''}`);
        meaning.classList.add('on');
        void speak(`${w} means ${words?.[w] ?? ''}`);
      });
      p.append(b);
    });
    return p;
  }

  function card(p: DiscoveryPack, k: number) {
    clearPips();
    const cd = p.cards[k];
    const t = young ? cd.young : cd.older;
    const total = p.cards.length + photosFor(p.id).length + 1;
    const meaning = h('div', { class: 'disc-meaning', role: 'status' });
    const body = young ? t.text.map((x) => h('p', {}, x)) : t.text.map((x) => richText(x, cd.words, meaning));
    const hear = button({ icon: 'soundOn', aria: 'Read it to me', colour: 'blue', big: true, onClick: () => void speak(sayCard(t)) });
    const prev = button({ icon: 'back', aria: k === 0 ? 'Back to the exhibit' : 'Back one', colour: 'white', round: true, onClick: () => (k === 0 ? exhibitPage(p) : card(p, k - 1)) });
    const next = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => (k < p.cards.length - 1 ? card(p, k + 1) : photosFor(p.id).length ? photos(p) : tryIt(p)) });
    s.main.replaceChildren(h('div', { class: `disc-card ${young ? 'young' : ''}`, style: `--c:${p.colour}` },
      h('div', { class: 'disc-pic', html: cd.pic }),
      h('div', { class: 'disc-words' },
        h('h2', {}, t.title),
        ...body,
        meaning,
        h('div', { class: 'disc-wow' }, iconEl('star'), h('b', {}, 'Wow! '), t.wow),
        h('div', { class: 'fr-count' }, `${k + 1} of ${total}`),
        h('div', { class: 'row' }, prev, hear, next))));
    s.setAgain(() => void speak(sayCard(t)));
    onArrow = (dir) => (dir > 0 ? next.click() : prev.click());
    // Ezra hears every card; Ebony-Rose reads, with the speaker there if she wants it
    void speak(young ? sayCard(t) : t.title);
    next.focus();
  }

  function tryIt(p: DiscoveryPack) {
    clearPips();
    const t = p.tryAtHome;
    const text = young ? t.young : t.older;
    const sources = young ? null : h('div', { class: 'disc-sources' }, h('b', {}, 'Where we found this'),
      h('ul', {}, ...p.sources.map((x) => h('li', {}, `${x.site}: ${x.title}`))));
    const nPhotos = photosFor(p.id).length;
    const prev = button({ icon: 'back', aria: 'Back one', colour: 'white', round: true, onClick: () => (nPhotos ? photos(p, nPhotos - 1) : card(p, p.cards.length - 1)) });
    const go = button({ icon: 'tick', label: 'Done', colour: 'green', big: true, onClick: () => stageDoneThen(p, 'explore') });
    s.main.replaceChildren(h('div', { class: `disc-card ${young ? 'young' : ''}`, style: `--c:${p.colour}` },
      h('div', { class: 'disc-pic', html: t.pic }),
      h('div', { class: 'disc-words' },
        h('h2', {}, 'Try it at home'),
        h('p', {}, text),
        t.grownUp ? h('p', { class: 'disc-grownup' }, h('b', {}, 'For grown-ups: '), t.grownUp) : null,
        sources,
        h('div', { class: 'fr-count' }, `${p.cards.length + nPhotos + 1} of ${p.cards.length + nPhotos + 1}`),
        h('div', { class: 'row' }, prev, button({ icon: 'soundOn', aria: 'Read it to me', colour: 'blue', big: true, onClick: () => void speak(`Try it at home. ${text}`) }), go))));
    s.setAgain(() => void speak(`Try it at home. ${text}`));
    onArrow = (dir) => (dir > 0 ? go.click() : prev.click());
    void speak(young ? `Try it at home! ${text}` : 'Try it at home!');
    go.focus();
  }

  // ---------------------------------------------------------------- quiz
  function quiz(p: DiscoveryPack) {
    onArrow = null;
    const qs: (YoungQ | OlderQ)[] = young ? shuffled(p.youngQuiz, r) : shuffled(p.olderQuiz, r);
    let i = 0, right = 0, tries = 0, locked = false, shownAt = 0;
    const pips = h('div', { class: 'hw-pips', 'aria-hidden': 'true' });
    qs.forEach(() => pips.append(h('i')));
    clearPips();
    s.head.insertBefore(pips, s.head.lastElementChild);
    const askEl = h('div', { class: 'hw-asked' });
    const prompt = h('div', { class: 'fr-prompt' });
    const choices = h('div', { class: 'fr-choices' });
    s.main.replaceChildren(h('div', { class: 'fr-quiz disc-quiz', style: `--c:${p.colour}` }, askEl, prompt, choices));
    const qKey = (e: KeyboardEvent) => { if (/^[1-5]$/.test(e.key)) choices.querySelector<HTMLButtonElement>(`[data-key="${e.key}"]:not([disabled])`)?.click(); };
    window.addEventListener('keydown', qKey);
    offKeys?.();
    offKeys = () => window.removeEventListener('keydown', qKey);

    const choice = (label: HTMLElement | string, ok: boolean, k: number, cls = '') => {
      const b = h('button', { class: `fr-choice ${cls}`, type: 'button', 'data-key': String(k + 1), 'data-right': String(ok) }, label);
      b.addEventListener('click', () => answer(b, ok));
      return b;
    };

    function show() {
      locked = false; tries = 0; shownAt = performance.now();
      prompt.className = 'fr-prompt';
      [...pips.children].forEach((x, k) => x.classList.toggle('now', k === i));
      const q = qs[i];
      askEl.textContent = q.q;
      s.setAgain(() => void speak(q.q));
      void speak(q.q);
      if (young) {
        const yq = q as YoungQ;
        prompt.replaceChildren(button({ icon: 'soundOn', aria: 'Say it again', colour: 'blue', big: true, onClick: () => void speak(yq.q) }));
        const order = shuffled(yq.options.map((_, k) => k), r);
        choices.replaceChildren(...order.map((k, n) => { const opt = yq.options[k]; const b = choice(h('span', {}, h('span', { html: opt.pic }), h('small', {}, opt.label)), k === yq.answer, n, 'pic'); b.setAttribute('aria-label', opt.label); return b; }));
        return;
      }
      const oq = q as OlderQ;
      prompt.replaceChildren();
      if (oq.kind === 'pick') {
        const order = shuffled(oq.options.map((_, k) => k), r);
        choices.replaceChildren(...order.map((k, n) => choice(oq.options[k], k === oq.answer, n)));
      } else if (oq.kind === 'tf') {
        choices.replaceChildren(
          choice(h('span', { class: 'disc-tf' }, iconEl('tick'), 'True'), oq.answer === true, 0, 'tf true'),
          choice(h('span', { class: 'disc-tf' }, iconEl('cross'), 'False'), oq.answer === false, 1, 'tf false'));
      } else orderQ(oq);
    }

    // Tap the steps in the right order
    function orderQ(q: Extract<OlderQ, { kind: 'order' }>) {
      let at = 0;
      const placed = h('ol', { class: 'disc-order' }, ...q.steps.map(() => h('li', {}, '')));
      prompt.replaceChildren(placed);
      prompt.classList.add('wide');
      const tiles = shuffled(q.steps.map((st, k) => ({ st, k })), r).map(({ st, k }, n) => {
        const b = h('button', { class: 'fr-choice disc-step', type: 'button', 'data-key': String(n + 1), 'data-step': String(k), 'data-right': String(k === 0) }, st);
        b.addEventListener('click', () => {
          if (locked) return;
          if (k === at) {
            sfx('tap');
            placed.children[at].textContent = st;
            placed.children[at].classList.add('on');
            b.setAttribute('disabled', ''); b.classList.add('good');
            at++;
            choices.querySelectorAll<HTMLElement>('.disc-step').forEach((x) => x.setAttribute('data-right', String(Number(x.dataset.step) === at)));
            if (at === q.steps.length) finishQ(tries === 0, 'Brilliant, all in order!');
            return;
          }
          tries++;
          sfx('oops');
          b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400);
          if (tries >= 2) choices.querySelector<HTMLElement>(`[data-step="${at}"]`)?.classList.add('glow');
          void speak('Not that one yet. What comes next?');
        });
        return b;
      });
      choices.replaceChildren(...tiles);
    }

    function answer(b: HTMLElement, ok: boolean) {
      if (locked) return;
      if (ok) { b.classList.add('good'); finishQ(tries === 0); return; }
      tries++;
      sfx('oops');
      b.classList.add('bad'); b.setAttribute('disabled', '');
      if (tries >= 2 || choices.querySelectorAll('button:not([disabled])').length <= 1) {
        locked = true;
        const tk = countAnswer(c, false, (performance.now() - shownAt) / 1000, 'discover');
        if (tk) ticket = tk;
        choices.querySelector('[data-right="true"]')?.classList.add('glow');
        pips.children[i]?.classList.add('done');
        void speak("Here's the answer.").then(() => setTimeout(nextQ, 1400));
      } else void speak('Not quite. Try again!');
    }

    function finishQ(first: boolean, cheer?: string) {
      locked = true;
      sfx('coin');
      if (first) right++;
      const tk = countAnswer(c, first, (performance.now() - shownAt) / 1000, 'discover');
      if (tk) { ticket = tk; s.toast('You earned a train ticket!'); sfx('cheer'); }
      pips.children[i]?.classList.add(first ? 'star' : 'done');
      void speak(cheer ?? ['Yes!', 'Well done!', 'Brilliant!', 'You got it!'][Math.floor(r() * 4)]).then(() => setTimeout(nextQ, 300));
    }

    function nextQ() {
      i++;
      if (i < qs.length) { show(); return; }
      offKeys?.(); offKeys = null;
      clearPips();
      const d = (progressFor(c.key).discovery![p.id] ??= { best: 0 });
      d.best = Math.max(d.best, right);
      const passed = right >= passMark(qs.length);
      if (passed) d.passed = dayKey();
      touchProgress(c.key);
      const tk = countRound(c);
      if (tk) ticket = tk;
      const sticker = passed
        ? h('div', { class: 'disc-sticker', style: `--c:${p.colour}` }, h('span', { html: p.icon }), h('b', {}, `${p.title} sticker!`))
        : h('p', { class: 'fr-note' }, young ? 'Have another go to fill it with gold!' : `Get ${passMark(qs.length)} right to fill it with gold.`);
      if (passed) markStage(p, 'discover');
      endCard(s, { right, total: qs.length, ticket, extra: sticker, headline: passed ? (right === qs.length ? 'Every one right!' : 'You found out!') : undefined, onBack: () => exhibitPage(p, 'discover'), onAgain: () => quiz(p) });
      if (passed) setTimeout(() => void speak(`You earned the ${p.title} sticker!`, { queue: true }), 200);
    }
    show();
  }

  const onKey = (e: KeyboardEvent) => {
    // The garden room handles its own keys
    if (view === 'garden') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (view === 'hall') leave();
      else if (view === 'stage' && here) exhibitPage(here);
      else hall();
      return;
    }
    if (e.key === 'ArrowRight' && onArrow) { e.preventDefault(); onArrow(1); }
    if (e.key === 'ArrowLeft' && onArrow) { e.preventDefault(); onArrow(-1); }
  };
  window.addEventListener('keydown', onKey);
  if (location.search.includes('test')) (window as any).__disc = { hall, mine: () => myMuseum(), garden: () => myGardenPage(), gardenData: () => progressFor(c.key).myGarden, resetGarden: () => { progressFor(c.key).myGarden = emptyGarden(); touchProgress(c.key); }, exhibit: (id: string) => exhibitPage(DISCOVERY_PACKS.find((x) => x.id === id)!), stage: (id: string, st: Stage) => runStage(DISCOVERY_PACKS.find((x) => x.id === id)!, st), open: (id: string) => openPack(DISCOVERY_PACKS.find((x) => x.id === id)!), card: (id: string, k: number) => card(DISCOVERY_PACKS.find((x) => x.id === id)!, k), tryIt: (id: string) => tryIt(DISCOVERY_PACKS.find((x) => x.id === id)!), quiz: (id: string) => quiz(DISCOVERY_PACKS.find((x) => x.id === id)!), table };
  table();
  return leave;
}
