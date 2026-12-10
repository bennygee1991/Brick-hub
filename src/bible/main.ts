/**
 * Bible Quest: a calm, quiet corner of the app. Inside are Colouring Corner
 * (ten original pictures, one for each of the family's chosen scriptures),
 * the Scripture Garden (each scripture is a plant the child grows by learning
 * it) and My pictures (everything this child has coloured).
 *
 * Silent by design: no music, sound effects or speaking, no timers, scores
 * or rewards, and nothing is shared. Pictures stay on this tablet and the
 * family's home server.
 */
import '../ui/styles.css';
import './bible.css';
import { avatarIcon } from '../ui/avatarIcon';
import { rotatePrompt } from '../ui/rotate';
import { installDismiss } from '../ui/dismiss';
import { child, type Child } from '../family/family';
import { go, registerSW, startSync } from '../family/sync';
import { GALLERY_ART, PENCILS_ART } from './art';
import { GARDEN_ART } from './gardenArt';
import { gardenScreen, plantScreen, type GardenCtx } from './gardenUi';
import { colouringEditor, drawLines } from './colouring';
import { pictureSvg } from './pictures';
import { scripture, SCRIPTURES } from './scriptures';
import { deleteArt, listArt, syncArt, type Art } from './store';
import { bqButton, el, ICONS } from './ui';

installDismiss();
rotatePrompt(document.body);
registerSW();
// Garden progress is part of the family save, so it syncs with the home server like homework
startSync();

const root = document.getElementById('app')!;
const params = new URLSearchParams(location.search);
const me: Child | undefined = child(params.get('child'));
const TEST = params.has('test');

const lineArtUrl = (id: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pictureSvg(id))}`;

function head(title: string, onBack: () => void, ...extra: (HTMLElement | null)[]) {
  return el('header', { class: 'bq-bar' },
    bqButton({ icon: ICONS.back, label: 'Back', cls: 'bq-back', onClick: onBack }),
    el('h1', { class: 'bq-title' }, title), ...extra.filter(Boolean) as HTMLElement[]);
}

// ---------------------------------------------------------------- Bible Quest's front room

async function hub(c: Child) {
  const pics = await listArt(c.key);
  const card = (art: string, name: string, onClick: () => void, note?: string) => {
    const b = el('button', { class: 'big-door bq-door', type: 'button', 'aria-label': name },
      el('span', { class: 'bq-door-art', html: art }), el('b', {}, name), note ? el('small', {}, note) : null);
    b.addEventListener('click', onClick);
    return b;
  };
  root.replaceChildren(el('div', { class: 'bq-screen bq-home' },
    head('Bible Quest', () => go('launcher', { child: c.key }), el('div', { class: 'bq-me', html: avatarIcon(c.animal, c.colour) })),
    el('div', { class: 'bq-doors' },
      card(PENCILS_ART, 'Colouring Corner', () => pages(c)),
      card(GARDEN_ART, 'Scripture Garden', () => gardenScreen(garden(c))),
      card(GALLERY_ART, 'My pictures', () => gallery(c), pics.length ? `${pics.length} saved` : undefined))));
}

// ---------------------------------------------------------------- choosing a picture

function pages(c: Child) {
  const grid = el('div', { class: 'bq-grid', role: 'list' });
  for (const s of SCRIPTURES) {
    const b = el('button', { class: 'bq-card', type: 'button', role: 'listitem', 'aria-label': `${s.title}, ${s.ref}`, 'data-page': s.id },
      el('span', { class: 'bq-thumb' }, el('img', { src: lineArtUrl(s.id), alt: '' })),
      el('b', {}, s.title), el('small', {}, s.ref));
    b.addEventListener('click', () => open(c, s.id, undefined, () => pages(c)));
    grid.append(b);
  }
  root.replaceChildren(el('div', { class: 'bq-screen bq-pages' },
    head('Colouring Corner', () => void hub(c), bqButton({ icon: ICONS.pictures, label: 'My pictures', onClick: () => void gallery(c) })),
    el('div', { class: 'bq-scroll' }, grid)));
}

// ---------------------------------------------------------------- My pictures

const urls: string[] = [];
async function gallery(c: Child) {
  urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
  const screen = el('div', { class: 'bq-screen bq-gallery' });
  const draw = (pics: Art[]) => {
    const grid = el('div', { class: 'bq-grid', role: 'list' });
    for (const a of pics) {
      const s = scripture(a.page);
      if (!s || !a.png) continue;
      const u = URL.createObjectURL(a.png);
      urls.push(u);
      const openBtn = el('button', { class: 'bq-card', type: 'button', 'aria-label': `Carry on colouring ${s.title}`, 'data-art': a.id },
        el('span', { class: 'bq-thumb' }, el('img', { src: u, alt: '' }), el('img', { class: 'lines', src: lineArtUrl(s.id), alt: '' })),
        el('b', {}, s.title), el('small', {}, s.ref));
      openBtn.addEventListener('click', () => open(c, s.id, a.id, () => void gallery(c)));
      const bin = bqButton({ icon: ICONS.bin, label: 'Throw away', cls: 'bq-bin', showLabel: false, onClick: () => confirmDelete(screen, s.title, async () => { await deleteArt(a.id); void gallery(c); }) });
      grid.append(el('div', { class: 'bq-keep', role: 'listitem' }, openBtn, bin));
    }
    const empty = el('div', { class: 'bq-empty' }, el('span', { html: GALLERY_ART }), el('p', {}, 'Pictures you colour are kept here.'),
      bqButton({ icon: ICONS.brush, label: 'Start colouring', onClick: () => pages(c) }));
    screen.replaceChildren(
      head('My pictures', () => void hub(c), bqButton({ icon: ICONS.brush, label: 'Colouring Corner', onClick: () => pages(c) })),
      el('div', { class: 'bq-scroll' }, grid.childElementCount ? grid : empty));
  };
  root.replaceChildren(screen);
  draw(await listArt(c.key));
  // Bring in pictures coloured on another tablet at home, then redraw if anything changed
  const before = (await listArt(c.key)).map((a) => a.id + a.updated).join();
  await syncArt(c.key);
  const after = await listArt(c.key);
  if (screen.isConnected && after.map((a) => a.id + a.updated).join() !== before) draw(after);
}

function confirmDelete(host: HTMLElement, title: string, yes: () => void) {
  const box = el('div', { class: 'bq-confirm', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Throw this picture away?' },
    el('div', { class: 'bq-confirm-card' },
      el('p', {}, `Throw away “${title}”?`),
      el('div', { class: 'bq-confirm-row' },
        bqButton({ icon: ICONS.back, label: 'Keep it', onClick: () => box.remove() }),
        bqButton({ icon: ICONS.bin, label: 'Throw away', cls: 'bq-danger', onClick: () => { box.remove(); yes(); } }))));
  host.append(box);
  (box.querySelector('button') as HTMLButtonElement).focus();
}

const garden = (c: Child): GardenCtx => ({
  root, child: c, home: () => void hub(c),
  // From the garden: carry on with this picture if it was started, otherwise a fresh copy
  colour: async (pageId) => {
    const mine = (await listArt(c.key)).find((a) => a.page === pageId);
    open(c, pageId, mine?.id, () => void plantScreen(garden(c), pageId));
  },
});

function open(c: Child, pageId: string, artId: string | undefined, back: () => void) {
  const s = scripture(pageId);
  if (!s) return;
  void colouringEditor(root, { child: c.key, page: s, artId, onBack: back, onPictures: () => void gallery(c), onAnother: () => pages(c), onGarden: () => void plantScreen(garden(c), pageId) });
}

// ---------------------------------------------------------------- start

if (!me) go('launcher');
else {
  void hub(me);
  void syncArt(me.key);
  if (TEST) (window as unknown as Record<string, unknown>).__bq = { hub: () => hub(me), pages: () => pages(me), gallery: () => gallery(me), garden: () => gardenScreen(garden(me)), plant: (id: string) => plantScreen(garden(me), id), open: (id: string, art?: string) => open(me, id, art, () => pages(me)), drawLines };
}

document.addEventListener('gesturestart', (e) => e.preventDefault());
