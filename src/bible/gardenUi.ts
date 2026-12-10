/**
 * The Scripture Garden's screens: the garden, one plant, and the five
 * learning steps. Quiet and calm like the rest of Bible Quest: no sounds,
 * timers, scores or rewards. The plants themselves are the progress.
 */
import { progressFor, touchProgress, type Child } from '../family/family';
import { pictureSvg } from './pictures';
import { scripture, SCRIPTURES, type Scripture } from './scriptures';
import { listArt } from './store';
import { bqButton, el, ICONS } from './ui';
import { quietGate } from './gate';
import { FLOWER_COLOURS, plantSvg, STAGE_NAMES, TREE_STAGE_NAMES } from './gardenArt';
import {
  bookChoices, buildTiles, choices, completeStep, emptyPlant, fade, fadeLevels, isLearnt, isThirsty, memoryLine,
  nextStep, resetPlant, splitRef, stageOf, STEP_INFO, STEPS, water, type Plant, type StepId,
} from './garden';

export interface GardenCtx {
  root: HTMLElement;
  child: Child;
  /** Back to Bible Quest's front room. */
  home: () => void;
  /** Open this scripture's picture in Colouring Corner. */
  colour: (pageId: string) => void;
}

const young = (c: Child) => c.yearGroup === 'R' || c.yearGroup === '1';
const lineArt = (id: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pictureSvg(id))}`;
const colourOf = (id: string) => FLOWER_COLOURS[Math.max(0, SCRIPTURES.findIndex((s) => s.id === id)) % FLOWER_COLOURS.length];

function plantFor(c: Child, id: string): Plant {
  const p = progressFor(c.key);
  p.garden ??= {};
  const plant = (p.garden[id] ??= emptyPlant());
  // Key scriptures start as trees, unless a grown-up has changed it
  plant.key ??= !!SCRIPTURES.find((s) => s.id === id)?.key;
  return plant;
}
const save = (c: Child) => touchProgress(c.key);
const stageName = (p: Plant) => (p.key ? TREE_STAGE_NAMES : STAGE_NAMES)[stageOf(p)];
const plantPic = (id: string, p: Plant, cls?: string) => plantSvg(stageOf(p), colourOf(id), { tree: p.key, thirsty: isThirsty(p), cls });

function bar(title: string, back: () => void, ...extra: HTMLElement[]) {
  return el('header', { class: 'bq-bar' }, bqButton({ icon: ICONS.back, label: 'Back', cls: 'bq-back', onClick: back }), el('h1', { class: 'bq-title' }, title), ...extra);
}

/** The child's own coloured version of the page if there is one, otherwise the outline. */
async function pagePicture(c: Child, id: string): Promise<HTMLElement> {
  const box = el('span', { class: 'bq-thumb sg-pic' }, el('img', { src: lineArt(id), alt: '', class: 'lines' }));
  const mine = (await listArt(c.key)).find((a) => a.page === id);
  if (mine?.png) box.prepend(el('img', { src: URL.createObjectURL(mine.png), alt: '' }));
  return box;
}

// ---------------------------------------------------------------- the garden

export function gardenScreen(g: GardenCtx): void {
  const { child: c } = g;
  const beds = el('div', { class: 'sg-beds', role: 'list' });
  for (const s of SCRIPTURES) {
    const p = plantFor(c, s.id);
    const thirsty = isThirsty(p);
    const b = el('button', {
      class: `sg-bed ${p.key ? 'key' : ''} ${thirsty ? 'thirsty' : ''}`, type: 'button', role: 'listitem', 'data-id': s.id,
      'aria-label': `${s.ref}, ${s.title}: ${stageName(p).toLowerCase()}${thirsty ? ', needs watering' : ''}`,
    }, el('span', { class: 'sg-bed-plant', html: plantPic(s.id, p) }), el('span', { class: 'sg-sign' }, s.ref));
    b.addEventListener('click', () => void plantScreen(g, s.id));
    beds.append(b);
  }
  const grown = bqButton({ icon: ICONS.grownups, label: 'Grown-ups', onClick: () => quietGate(screen, 'Open the garden settings?', () => grownups(g)) });
  const screen = el('div', { class: 'bq-screen sg-garden' }, bar('Scripture Garden', g.home, grown), el('div', { class: 'sg-ground' }, beds));
  g.root.replaceChildren(screen);
}

// ---------------------------------------------------------------- one plant

export async function plantScreen(g: GardenCtx, id: string, note?: string): Promise<void> {
  const { child: c } = g;
  const s = scripture(id);
  if (!s) return gardenScreen(g);
  const p = plantFor(c, id);
  const next = nextStep(p);
  const steps = el('ol', { class: 'sg-steps' });
  STEPS.forEach((st) => {
    const done = p.done.includes(st);
    steps.append(el('li', { class: done ? 'done' : st === next ? 'now' : '' },
      el('span', { class: 'sg-tick', html: done ? ICONS.tick : '' }), el('span', {}, STEP_INFO[st].name)));
  });
  const actions = el('div', { class: 'sg-actions' });
  if (next) actions.append(bqButton({ icon: ICONS.sprout, label: STEP_INFO[next].name, cls: 'sg-go', onClick: () => runStep(g, s, next) }));
  else if (isThirsty(p)) actions.append(bqButton({ icon: ICONS.water, label: 'Water it', cls: 'sg-go', onClick: () => remember(g, s, 'water') }));
  else actions.append(bqButton({ icon: ICONS.sprout, label: 'Practise again', cls: 'sg-go', onClick: () => remember(g, s, 'practise') }));
  actions.append(bqButton({ icon: ICONS.brush, label: 'Colour this picture', onClick: () => g.colour(id) }));

  const card = el('div', { class: 'sg-card' },
    el('h2', {}, s.title),
    el('p', { class: 'bq-done-ref' }, s.ref),
    p.done.length ? el('p', { class: 'sg-teaches' }, s.teaches) : null,
    note ? el('p', { class: 'sg-note', role: 'status' }, note) : null,
    isLearnt(p) ? el('p', { class: 'sg-learnt' }, isThirsty(p) ? 'Time for a little water: say it again.' : 'You know this one.') : steps,
    actions);
  const left = el('div', { class: 'sg-left' },
    el('div', { class: 'sg-big', html: plantPic(id, p, 'sg-plant big') }),
    el('p', { class: 'sg-stage' }, stageName(p)));
  g.root.replaceChildren(el('div', { class: 'bq-screen sg-plant-screen' },
    bar(s.title, () => gardenScreen(g)),
    el('div', { class: 'sg-plant-wrap' }, left, card)));
  left.append(await pagePicture(c, id));
  (actions.querySelector('button') as HTMLElement | null)?.focus();
}

function grew(g: GardenCtx, s: Scripture, step: StepId) {
  const p = plantFor(g.child, s.id);
  completeStep(p, step);
  save(g.child);
  void plantScreen(g, s.id, step === 'said' ? 'It is in flower. Well done for learning it.' : 'Your plant grew.');
}

function runStep(g: GardenCtx, s: Scripture, step: StepId) {
  if (step === 'read') return read(g, s);
  if (step === 'match') return match(g, s);
  if (step === 'build') return build(g, s);
  if (step === 'remember') return remember(g, s, 'learn');
  return said(g, s);
}

function stepScreen(g: GardenCtx, s: Scripture, title: string, ...body: (HTMLElement | null)[]) {
  const screen = el('div', { class: 'bq-screen sg-step' }, bar(title, () => void plantScreen(g, s.id)), el('div', { class: 'sg-step-body' }, ...body.filter(Boolean) as HTMLElement[]));
  g.root.replaceChildren(screen);
  return screen;
}
const howTo = (g: GardenCtx, st: StepId) => el('p', { class: 'sg-how' }, young(g.child) ? STEP_INFO[st].young : STEP_INFO[st].older);

// ---- 1. Read it together
async function read(g: GardenCtx, s: Scripture) {
  const pic = await pagePicture(g.child, s.id);
  stepScreen(g, s, STEP_INFO.read.name,
    el('div', { class: 'sg-read' }, pic,
      el('div', { class: 'sg-card' }, el('p', { class: 'bq-done-ref' }, s.ref), el('h2', {}, s.title), el('p', { class: 'sg-teaches' }, s.teaches), howTo(g, 'read'),
        bqButton({ icon: ICONS.tick, label: 'We read it', cls: 'sg-go', onClick: () => grew(g, s, 'read') }))));
  (g.root.querySelector('.sg-go') as HTMLElement).focus();
}

// ---- 2. Match it
function match(g: GardenCtx, s: Scripture) {
  const y = young(g.child);
  const msg = el('p', { class: 'sg-msg', role: 'status' });
  const askPicture = () => {
    const opts = el('div', { class: 'sg-options pics' });
    for (const o of choices(s, y ? 2 : 3)) {
      const b = el('button', { class: 'sg-option', type: 'button', 'aria-label': o.title, 'data-id': o.id }, el('span', { class: 'bq-thumb' }, el('img', { src: lineArt(o.id), alt: '' })));
      b.addEventListener('click', () => {
        if (o.id !== s.id) { b.disabled = true; msg.textContent = 'Not that one. Try another.'; return; }
        if (y) grew(g, s, 'match'); else askRef();
      });
      opts.append(b);
    }
    stepScreen(g, s, STEP_INFO.match.name, howTo(g, 'match'), el('div', { class: 'sg-prompt' }, el('b', {}, s.ref), el('span', {}, s.title)), opts, msg);
    (opts.querySelector('button') as HTMLElement).focus();
  };
  const askRef = () => {
    msg.textContent = '';
    const opts = el('div', { class: 'sg-options words' });
    for (const o of choices(s, 3)) {
      const b = bqButton({ label: o.ref, cls: 'sg-word-btn', onClick: () => {
        if (o.id !== s.id) { b.disabled = true; msg.textContent = 'Not that one. Try another.'; return; }
        grew(g, s, 'match');
      } });
      opts.append(b);
    }
    stepScreen(g, s, STEP_INFO.match.name, el('p', { class: 'sg-how' }, 'Which scripture goes with this picture?'), el('span', { class: 'bq-thumb sg-pic' }, el('img', { src: lineArt(s.id), alt: s.title })), opts, msg);
    (opts.querySelector('button') as HTMLElement).focus();
  };
  askPicture();
}

// ---- 3. Build it
function build(g: GardenCtx, s: Scripture) {
  const r = splitRef(s.ref);
  const msg = el('p', { class: 'sg-msg', role: 'status' });
  if (young(g.child)) {
    const opts = el('div', { class: 'sg-options words' });
    for (const book of bookChoices(s)) {
      const b = bqButton({ label: book, cls: 'sg-word-btn', onClick: () => {
        if (book !== r.book) { b.disabled = true; msg.textContent = 'Not that one. Try the other.'; return; }
        grew(g, s, 'build');
      } });
      opts.append(b);
    }
    stepScreen(g, s, STEP_INFO.build.name, howTo(g, 'build'),
      el('div', { class: 'sg-slots' }, el('span', { class: 'sg-slot empty' }, '?'), el('span', { class: 'sg-slot fixed' }, `${r.chapter}:${r.verse}`)), opts, msg);
    (opts.querySelector('button') as HTMLElement).focus();
    return;
  }
  const order = ['book', 'chapter', 'verse'] as const;
  const slots = order.map((k) => el('span', { class: 'sg-slot empty', 'data-slot': k }, k === 'book' ? 'Book' : k === 'chapter' ? 'Chapter' : 'Verse'));
  let at = 0;
  const tiles = el('div', { class: 'sg-options words' });
  for (const t of buildTiles(s)) {
    const b = bqButton({ label: t.text, cls: 'sg-word-btn', onClick: () => {
      if (t.slot !== order[at]) { msg.textContent = t.slot === null ? `“${t.text}” isn't in this scripture.` : 'Not yet. Which comes next?'; return; }
      slots[at].textContent = t.text;
      slots[at].classList.remove('empty');
      b.disabled = true;
      msg.textContent = '';
      at++;
      if (at === 3) grew(g, s, 'build');
      else (tiles.querySelector('button:not([disabled])') as HTMLElement)?.focus();
    } });
    tiles.append(b);
  }
  stepScreen(g, s, STEP_INFO.build.name, howTo(g, 'build'), el('div', { class: 'sg-slots' }, slots[0], slots[1], el('span', { class: 'sg-colon' }, ':'), slots[2]), tiles, msg);
  (tiles.querySelector('button') as HTMLElement).focus();
}

// ---- 4. Remember it (also the review, "Water it", and "Practise again")
function remember(g: GardenCtx, s: Scripture, why: 'learn' | 'water' | 'practise') {
  const y = young(g.child);
  const levels = fadeLevels(y);
  // A review starts with some words already hidden
  let level = why === 'learn' ? 0 : 1;
  const line = memoryLine(s);
  const draw = () => {
    const words = el('p', { class: 'sg-line' });
    for (const w of fade(line, level, y)) {
      if (!w.hidden) { words.append(el('span', { class: 'sg-w' }, w.text)); continue; }
      const gap = el('button', { class: 'sg-w gap', type: 'button', 'aria-label': 'Hidden word: tap to peek' }, w.hint || ' '.repeat(Math.max(3, w.text.length)));
      gap.addEventListener('click', () => { gap.textContent = w.text; gap.classList.add('peek'); gap.setAttribute('aria-label', w.text); });
      words.append(gap);
    }
    const last = level >= levels - 1;
    const dots = el('div', { class: 'sg-dots', 'aria-label': `Go ${level + 1} of ${levels}` }, ...Array.from({ length: levels }, (_, i) => el('i', { class: i <= level ? 'on' : '' })));
    const next = bqButton({ icon: last ? ICONS.tick : ICONS.forward, label: last ? 'I said it' : 'Next', cls: 'sg-go', onClick: () => {
      if (!last) { level++; draw(); return; }
      if (why === 'learn') grew(g, s, 'remember');
      else {
        const p = plantFor(g.child, s.id);
        if (why === 'water') water(p);
        save(g.child);
        void plantScreen(g, s.id, why === 'water' ? 'Watered. It is happy again.' : 'Lovely remembering.');
      }
    } });
    stepScreen(g, s, why === 'water' ? 'Water it' : STEP_INFO.remember.name,
      el('p', { class: 'sg-how' }, level === 0 ? 'Say it out loud.' : 'Say it out loud. Tap a gap to peek.'),
      el('p', { class: 'bq-done-ref' }, s.ref), words, dots, next);
    next.focus();
  };
  draw();
}

// ---- 5. Say it to a grown-up
async function said(g: GardenCtx, s: Scripture) {
  const y = young(g.child);
  const pic = await pagePicture(g.child, s.id);
  const screen = stepScreen(g, s, STEP_INFO.said.name,
    el('div', { class: 'sg-read' }, pic,
      el('div', { class: 'sg-card' }, el('p', { class: 'bq-done-ref' }, s.ref), el('h2', {}, s.title),
        y ? el('p', { class: 'sg-teaches' }, s.teaches) : null,
        howTo(g, 'said'),
        bqButton({ icon: ICONS.tick, label: 'Said it!', cls: 'sg-go', onClick: () => quietGate(screen, `Did ${g.child.displayName} say ${s.ref} and what it teaches?`, () => grew(g, s, 'said')) }))));
  (screen.querySelector('.sg-go') as HTMLElement).focus();
}

// ---------------------------------------------------------------- grown-ups

function grownups(g: GardenCtx) {
  const { child: c } = g;
  const rows = el('div', { class: 'sg-admin' });
  const draw = () => {
    rows.replaceChildren(...SCRIPTURES.map((s) => {
      const p = plantFor(c, s.id);
      const status = isLearnt(p)
        ? `Learnt ${new Date(p.learnt!).toLocaleDateString('en-GB')}${isThirsty(p) ? ', review due now' : p.due ? `, next review ${new Date(p.due).toLocaleDateString('en-GB')}` : ''}`
        : `${stageName(p)} (${p.done.length} of 5 steps)`;
      const keyBtn = bqButton({ icon: ICONS.tree, label: p.key ? 'Key: a tree' : 'Make it a key one', onClick: () => { p.key = !p.key; save(c); draw(); } });
      keyBtn.setAttribute('aria-pressed', String(!!p.key));
      const again = bqButton({ icon: ICONS.again, label: 'Start again', onClick: () => {
        const box = el('div', { class: 'bq-confirm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Start again?' },
          el('div', { class: 'bq-confirm-card' }, el('p', {}, `Start ${s.ref} again from bare soil?`),
            el('div', { class: 'bq-confirm-row' },
              bqButton({ icon: ICONS.back, label: 'Keep it', onClick: () => box.remove() }),
              bqButton({ icon: ICONS.again, label: 'Start again', cls: 'bq-danger', onClick: () => { progressFor(c.key).garden![s.id] = resetPlant(p); save(c); box.remove(); draw(); } }))));
        screen.append(box);
        (box.querySelector('button') as HTMLElement).focus();
      } });
      return el('div', { class: 'sg-admin-row', 'data-id': s.id },
        el('span', { class: 'sg-admin-plant', html: plantPic(s.id, p) }),
        el('div', { class: 'sg-admin-text' }, el('b', {}, `${s.ref}: ${s.title}`), el('small', {}, status)),
        keyBtn, again);
    }));
  };
  draw();
  const screen = el('div', { class: 'bq-screen sg-grownups' },
    bar(`Garden: ${c.displayName}`, () => gardenScreen(g)),
    el('p', { class: 'sg-how pad' }, 'Key scriptures grow as trees. A plant that has been learnt asks for a short review after 1 day, 3 days, 1 week, 2 weeks, then every month.'),
    el('div', { class: 'bq-scroll' }, rows));
  g.root.replaceChildren(screen);
}
