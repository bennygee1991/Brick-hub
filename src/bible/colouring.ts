/**
 * Colouring Corner's drawing screen: a big picture, a paint bucket, a brush
 * in three sizes, a rubber, undo and redo, save and print. Completely silent:
 * nothing here plays a sound or speaks.
 *
 * Two stacked canvases: colours underneath, the black outlines on top (so
 * colouring never covers a line). Saving keeps the colour layer only.
 */
import { pictureSvg, VIEW_H, VIEW_W } from './pictures';
import { clipRect, growUnderLines, hexToRgb, History, paintMask, regionAt, wallMask, type Rect } from './fill';
import type { Scripture } from './scriptures';
import { getArt, newArtId, saveArt } from './store';
import { bqButton, el, ICONS } from './ui';

export const CW = 1000;
export const CH = 750;

export const PALETTE: { hex: string; name: string }[] = [
  { hex: '#E5484D', name: 'Red' }, { hex: '#F5A524', name: 'Orange' }, { hex: '#FFD84D', name: 'Yellow' }, { hex: '#A6E07A', name: 'Light green' },
  { hex: '#3E9B3A', name: 'Green' }, { hex: '#8ED0FF', name: 'Sky blue' }, { hex: '#3B6FE0', name: 'Blue' }, { hex: '#8B5CF6', name: 'Purple' },
  { hex: '#F2729B', name: 'Pink' }, { hex: '#8B5A2B', name: 'Brown' }, { hex: '#F6D2B0', name: 'Light skin' }, { hex: '#D49A6A', name: 'Tan skin' },
  { hex: '#6B4226', name: 'Dark skin' }, { hex: '#9AA5B1', name: 'Grey' }, { hex: '#2B2B2B', name: 'Black' }, { hex: '#FFFFFF', name: 'White' },
];
const SIZES = [{ px: 10, name: 'Small' }, { px: 24, name: 'Medium' }, { px: 48, name: 'Big' }];
type Tool = 'fill' | 'brush' | 'rubber';

/** Draws the page's outlines onto a canvas, as black lines on clear (white made see-through). */
export async function drawLines(ctx: CanvasRenderingContext2D, id: string): Promise<void> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(pictureSvg(id))}`;
  await img.decode();
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, CW, CH);
  ctx.drawImage(img, 0, 0, CW, CH);
  const data = ctx.getImageData(0, 0, CW, CH);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    const lum = (px[i] * 3 + px[i + 1] * 6 + px[i + 2]) / 10;
    px[i + 3] = 255 - lum;
    px[i] = px[i + 1] = px[i + 2] = 17;
  }
  ctx.putImageData(data, 0, 0);
}

export interface EditorOpts {
  child: string;
  page: Scripture;
  /** Continue a saved picture. */
  artId?: string;
  onBack: () => void;
  /** From the finished screen. */
  onPictures: () => void;
  onAnother: () => void;
  onGarden: () => void;
}

export async function colouringEditor(host: HTMLElement, o: EditorOpts): Promise<HTMLElement> {
  let artId = o.artId ?? null;
  let tool: Tool = 'fill';
  let colour = PALETTE[0].hex;
  let size = SIZES[1].px;
  let dirty = false;
  const history = new History(40);

  // ---- canvases
  const colourC = el('canvas', { class: 'bq-colours', width: CW, height: CH });
  const lineC = el('canvas', { class: 'bq-lines', width: CW, height: CH, tabindex: 0, role: 'img', 'aria-label': `${o.page.title}. Tap a space to colour it. With keys: arrows move, Enter colours.` });
  const cursor = el('div', { class: 'bq-cursor', hidden: true });
  const stage = el('div', { class: 'bq-stage' }, colourC, lineC, cursor);
  const ctx = colourC.getContext('2d', { willReadFrequently: true })!;
  const snap = document.createElement('canvas');
  snap.width = CW; snap.height = CH;
  const snapCtx = snap.getContext('2d', { willReadFrequently: true })!;
  const lineCtx = lineC.getContext('2d', { willReadFrequently: true })!;

  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, CW, CH);
  await drawLines(lineCtx, o.page.id);
  const wall = wallMask(lineCtx.getImageData(0, 0, CW, CH).data, CW, CH);

  if (artId) {
    const saved = await getArt(artId);
    if (saved?.png) {
      const bmp = await createImageBitmap(saved.png);
      ctx.drawImage(bmp, 0, 0, CW, CH);
    } else artId = null;
  }
  snapCtx.drawImage(colourC, 0, 0);

  // ---- undo and redo
  const undoBtn = bqButton({ icon: ICONS.undo, label: 'Undo', onClick: () => step('undo') });
  const redoBtn = bqButton({ icon: ICONS.redo, label: 'Redo', onClick: () => step('redo') });
  const refresh = () => { undoBtn.disabled = !history.canUndo; redoBtn.disabled = !history.canRedo; };
  const record = (box: Rect) => {
    if (!box.w || !box.h) return;
    const before = snapCtx.getImageData(box.x, box.y, box.w, box.h);
    const after = ctx.getImageData(box.x, box.y, box.w, box.h);
    snapCtx.putImageData(after, box.x, box.y);
    history.push({ box, before, after });
    dirty = true;
    status.textContent = '';
    refresh();
  };
  function step(which: 'undo' | 'redo') {
    const s = which === 'undo' ? history.undo() : history.redo();
    if (!s) return;
    const img = which === 'undo' ? s.before : s.after;
    ctx.putImageData(img, s.box.x, s.box.y);
    snapCtx.putImageData(img, s.box.x, s.box.y);
    dirty = true;
    status.textContent = '';
    refresh();
  }

  // ---- painting
  function fillAt(x: number, y: number) {
    const r = regionAt(wall, CW, CH, x, y);
    if (!r) return;
    const box = growUnderLines(r.mask, wall, CW, CH, r.box, 4);
    const data = ctx.getImageData(box.x, box.y, box.w, box.h);
    // paintMask works on the whole picture's indexes, so shift into the box
    const local = new Uint8Array(box.w * box.h);
    for (let yy = 0; yy < box.h; yy++) for (let xx = 0; xx < box.w; xx++) local[yy * box.w + xx] = r.mask[(box.y + yy) * CW + box.x + xx];
    paintMask(data.data, local, box.w, { x: 0, y: 0, w: box.w, h: box.h }, hexToRgb(colour));
    ctx.putImageData(data, box.x, box.y);
    record(box);
  }

  let stroke: { last: [number, number]; box: Rect } | null = null;
  const brushColour = () => (tool === 'rubber' ? '#FFFFFF' : colour);
  function startStroke(x: number, y: number) {
    stroke = { last: [x, y], box: { x, y, w: 0, h: 0 } };
    ctx.fillStyle = brushColour();
    ctx.beginPath(); ctx.arc(x, y, size / 2, 0, Math.PI * 2); ctx.fill();
  }
  function strokeTo(x: number, y: number) {
    if (!stroke) return;
    ctx.strokeStyle = brushColour();
    ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(...stroke.last); ctx.lineTo(x, y); ctx.stroke();
    const b = stroke.box;
    const x0 = Math.min(b.x, x), y0 = Math.min(b.y, y), x1 = Math.max(b.x + b.w, x), y1 = Math.max(b.y + b.h, y);
    stroke.box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    stroke.last = [x, y];
  }
  function endStroke() {
    if (!stroke) return;
    record(clipRect(stroke.box, CW, CH, size / 2 + 2));
    stroke = null;
  }

  const toCanvas = (e: PointerEvent): [number, number] => {
    const r = lineC.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * CW, ((e.clientY - r.top) / r.height) * CH];
  };
  lineC.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cursor.hidden = true;
    const [x, y] = toCanvas(e);
    if (tool === 'fill') { fillAt(x, y); return; }
    lineC.setPointerCapture(e.pointerId);
    startStroke(x, y);
  });
  lineC.addEventListener('pointermove', (e) => {
    if (!stroke) return;
    const evs = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
    for (const ev of evs.length ? evs : [e]) strokeTo(...toCanvas(ev));
  });
  const up = () => endStroke();
  lineC.addEventListener('pointerup', up);
  lineC.addEventListener('pointercancel', up);
  lineC.addEventListener('lostpointercapture', up);

  // ---- keyboard: a ring that moves with the arrows
  let kx = CW / 2, ky = CH / 2, penDown = false;
  const placeCursor = () => {
    cursor.hidden = false;
    cursor.style.left = `${(kx / CW) * 100}%`;
    cursor.style.top = `${(ky / CH) * 100}%`;
    cursor.classList.toggle('down', penDown);
  };
  lineC.addEventListener('focus', () => { if (lineC.matches(':focus-visible')) placeCursor(); });
  lineC.addEventListener('blur', () => { if (penDown) { penDown = false; endStroke(); } cursor.hidden = true; });
  lineC.addEventListener('keydown', (e) => {
    const stepPx = e.shiftKey ? 8 : 30;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-stepPx, 0], ArrowRight: [stepPx, 0], ArrowUp: [0, -stepPx], ArrowDown: [0, stepPx] };
    if (moves[e.key]) {
      e.preventDefault();
      kx = Math.max(0, Math.min(CW - 1, kx + moves[e.key][0]));
      ky = Math.max(0, Math.min(CH - 1, ky + moves[e.key][1]));
      if (penDown) strokeTo(kx, ky);
      placeCursor();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (tool === 'fill') fillAt(kx, ky);
      else if (!penDown) { penDown = true; startStroke(kx, ky); } else { penDown = false; endStroke(); }
      placeCursor();
    } else if (e.key === 'Escape' && penDown) {
      penDown = false; endStroke(); placeCursor();
    }
  });

  // ---- the menu: tools, sizes and colours, tucked behind one corner button
  const toolBtns = new Map<Tool, HTMLButtonElement>();
  const sizeBtns: HTMLButtonElement[] = [];
  const swatches: HTMLButtonElement[] = [];
  const menuDot = el('span', { class: 'bq-menu-dot' });
  const menuTool = el('span', { class: 'bq-menu-tool' });
  const menuBtn = el('button', { class: 'bq-fab bq-menu-btn', type: 'button', 'aria-label': 'Colours and brushes', 'aria-expanded': 'false', 'aria-haspopup': 'dialog' }, menuDot, menuTool);
  const scrim = el('div', { class: 'bq-scrim', hidden: true });
  const menu = el('div', { class: 'bq-menu', role: 'dialog', 'aria-label': 'Colours and brushes', hidden: true });
  const showChoice = () => {
    menuDot.style.background = tool === 'rubber' ? '#fff' : colour;
    menuTool.innerHTML = tool === 'fill' ? ICONS.bucket : tool === 'brush' ? ICONS.brush : ICONS.rubber;
    stage.style.setProperty('--pick', tool === 'rubber' ? '#fff' : colour);
  };
  const openMenu = () => {
    menu.hidden = false; scrim.hidden = false;
    menuBtn.setAttribute('aria-expanded', 'true');
    (menu.querySelector('[aria-pressed="true"]') as HTMLElement | null ?? menu.querySelector('button') as HTMLElement).focus();
  };
  const closeMenu = (focusBack = true) => {
    if (menu.hidden) return;
    menu.hidden = true; scrim.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    if (focusBack) menuBtn.focus();
  };
  menuBtn.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  scrim.addEventListener('pointerdown', (e) => { e.preventDefault(); closeMenu(false); });
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); closeMenu(); } });

  const pickTool = (t: Tool) => {
    tool = t;
    toolBtns.forEach((b, k) => b.setAttribute('aria-pressed', String(k === t)));
    sizeRow.classList.toggle('off', t === 'fill');
    stage.dataset.tool = t;
    showChoice();
  };
  const tools = el('div', { class: 'bq-tools', role: 'group', 'aria-label': 'Tools' });
  for (const [t, icon, label] of [['fill', ICONS.bucket, 'Fill'], ['brush', ICONS.brush, 'Brush'], ['rubber', ICONS.rubber, 'Rubber']] as const) {
    // Fill needs nothing else, so the menu goes away; Brush and Rubber wait for a size or colour
    const b = bqButton({ icon, label, onClick: () => { pickTool(t); if (t === 'fill') closeMenu(); }, cls: 'bq-tool' });
    toolBtns.set(t, b);
    tools.append(b);
  }
  const sizeRow = el('div', { class: 'bq-sizes', role: 'group', 'aria-label': 'Brush size' });
  SIZES.forEach((s, i) => {
    const b = bqButton({ icon: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${[6, 12, 20][i]}" fill="#23324A"/></svg>`, label: s.name, onClick: () => {
      size = s.px;
      sizeBtns.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
      if (tool === 'fill') pickTool('brush');
      closeMenu();
    }, cls: 'bq-size' });
    b.setAttribute('aria-pressed', String(i === 1));
    sizeBtns.push(b);
    sizeRow.append(b);
  });
  const palette = el('div', { class: 'bq-palette', role: 'group', 'aria-label': 'Colours' });
  PALETTE.forEach((c, i) => {
    const b = el('button', { class: 'bq-swatch', type: 'button', 'aria-label': c.name, 'aria-pressed': String(i === 0), style: `--c:${c.hex}` });
    b.addEventListener('click', () => {
      colour = c.hex;
      swatches.forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
      if (tool === 'rubber') pickTool('brush');
      showChoice();
      closeMenu();
    });
    swatches.push(b);
    palette.append(b);
  });

  // ---- saving, printing, finishing
  const status = el('span', { class: 'bq-status', role: 'status' });
  async function save(): Promise<boolean> {
    const png = await new Promise<Blob | null>((ok) => colourC.toBlob(ok, 'image/png'));
    if (!png) return false;
    artId ??= newArtId(o.child);
    await saveArt({ id: artId, child: o.child, page: o.page.id, png });
    dirty = false;
    status.textContent = 'Saved in My pictures';
    return true;
  }
  const printBtn = bqButton({ icon: ICONS.print, label: 'Print', onClick: () => { closeMenu(); printPicture(colourC, lineC, o.page); } });
  menu.append(
    el('div', { class: 'bq-menu-row' }, tools, sizeRow),
    palette,
    el('div', { class: 'bq-menu-row bq-menu-extra' }, redoBtn, printBtn,
      bqButton({ icon: ICONS.cross, label: 'Close', onClick: () => closeMenu() })));

  const back = bqButton({ icon: ICONS.back, label: 'Back', cls: 'bq-fab bq-back', showLabel: false, onClick: async () => {
    // Nothing is lost: leaving keeps the picture in My pictures
    if (dirty) await save();
    o.onBack();
  } });
  undoBtn.classList.add('bq-fab');
  const doneBtn = bqButton({ icon: ICONS.save, label: 'Finished', cls: 'bq-fab bq-done-btn', onClick: () => void finish() });

  const screen = el('div', { class: 'bq-screen bq-editor' },
    el('div', { class: 'bq-full' }, stage),
    el('div', { class: 'bq-corner bq-tl' }, back),
    el('div', { class: 'bq-corner bq-tr' }, undoBtn, menuBtn),
    el('div', { class: 'bq-corner bq-br' }, doneBtn),
    status, scrim, menu);
  pickTool('fill');
  refresh();
  host.replaceChildren(screen);

  /** Saved: the picture with its scripture underneath, and where to go next. */
  async function finish() {
    closeMenu(false);
    await save();
    const img = el('img', { src: composite(colourC, lineC), alt: o.page.title, class: 'bq-done-pic' });
    const go = (fn: () => void) => () => fn();
    const done = el('div', { class: 'bq-screen bq-finished' },
      el('div', { class: 'bq-done-wrap' },
        el('div', { class: 'bq-done-frame' }, img),
        el('div', { class: 'bq-done-card' },
          el('h1', {}, o.page.title),
          el('p', { class: 'bq-done-ref' }, o.page.ref),
          el('p', { class: 'bq-done-q' }, o.page.question),
          el('div', { class: 'bq-done-row' },
            bqButton({ icon: ICONS.brush, label: 'Keep colouring', onClick: () => { host.replaceChildren(screen); } }),
            bqButton({ icon: ICONS.print, label: 'Print', onClick: () => printPicture(colourC, lineC, o.page) }),
            bqButton({ icon: ICONS.pictures, label: 'My pictures', onClick: go(o.onPictures) }),
            bqButton({ icon: ICONS.next, label: 'Colour another', onClick: go(o.onAnother) }),
            bqButton({ icon: ICONS.garden, label: 'Scripture Garden', cls: 'bq-wide', onClick: go(o.onGarden) })))));
    host.replaceChildren(done);
    (done.querySelector('.bq-btn') as HTMLElement).focus();
  }

  const w = window as unknown as Record<string, unknown>;
  if (new URLSearchParams(location.search).has('test')) {
    w.__bqEditor = {
      fillAt, save, step, finish, pick: (i: number) => swatches[i].click(), tool: (t: Tool) => pickTool(t),
      pixel: (x: number, y: number) => Array.from(ctx.getImageData(x, y, 1, 1).data),
      get artId() { return artId; }, get dirty() { return dirty; },
      get canUndo() { return history.canUndo; }, get canRedo() { return history.canRedo; },
    };
  }
  return screen;
}

/** The finished picture (colours with the outlines on top) as a PNG address. */
export function composite(colourC: HTMLCanvasElement, lineC: HTMLCanvasElement): string {
  const c = document.createElement('canvas');
  c.width = CW; c.height = CH;
  const x = c.getContext('2d')!;
  x.drawImage(colourC, 0, 0);
  x.drawImage(lineC, 0, 0);
  return c.toDataURL('image/png');
}

/** Opens the printer with one sheet: title, the picture, the reference and the question. */
export function printPicture(colourC: HTMLCanvasElement, lineC: HTMLCanvasElement, page: Scripture): void {
  document.querySelector('.print-sheet')?.remove();
  const img = el('img', { src: composite(colourC, lineC), alt: page.title });
  const sheet = el('div', { class: 'print-sheet bq-print' },
    el('h1', {}, page.title), img, el('p', { class: 'ref' }, page.ref), el('p', { class: 'q' }, page.question));
  document.body.append(sheet);
  const go = () => {
    const cleanup = () => { sheet.remove(); window.removeEventListener('afterprint', cleanup); };
    window.addEventListener('afterprint', cleanup);
    window.print();
  };
  if (img.complete) go(); else img.addEventListener('load', go, { once: true });
}

export const PICTURE_ASPECT = VIEW_W / VIEW_H;
