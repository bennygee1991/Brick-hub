/**
 * Fossil Dig: brush the sand away to find three fossils. A finger, the mouse
 * or the arrow keys move a big soft brush. Each fossil that is mostly showing
 * pops out and goes on the shelf in My Museum. Ebony-Rose answers a question
 * about how fossils form for each one, from the rocks pack's own cards.
 */
import { sfx } from '../../../core/audio';
import { isCalm } from '../../../core/calm';
import { BRUSH_PIC, FOSSILS } from '../../../discovery/pics4';
import { progressFor, touchProgress } from '../../../family/family';
import { button, h, htmlEl } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { CURIO } from '../curio';
import { right as yay, wrong as boop } from '../juice';
import { line, type MiniCtx } from './index';
import { BRUSH, digPicks, digSpots, ENOUGH, Sand, SAND_H, SAND_W } from './sand';

const R = 25;
/** How fossils form, a step at a time (card 3 of the rocks pack). */
export const FOSSIL_QS: { q: string; options: string[]; answer: number; evidence: string }[] = [
  { q: 'How does a fossil start to form?', options: ['Mud or sand buries an animal', 'Someone digs a deep hole', 'The Sun dries out a leaf'], answer: 0, evidence: 'an animal dies and is quickly buried by mud or sand' },
  { q: 'What squashes the layers below into rock?', options: ['More layers building up on top', 'Waves on the beach', 'Animals walking about'], answer: 0, evidence: 'more and more layers build up on top and squash the layers below into rock' },
  { q: 'What does water leave behind in the bones?', options: ['Minerals', 'Bubbles', 'Seeds'], answer: 0, evidence: 'water seeps into the bones and leaves minerals behind' },
];

export function fossilDig(x: MiniCtx): void {
  const say = (k: string) => line(x, k);
  const m = (progressFor(x.child.key).museum ??= {});
  const first = !m.fossils?.length;
  const picks = digPicks(FOSSILS.map((f) => f.id), m.fossils ?? [], x.r), spots = digSpots(x.r);
  const sand = new Sand();
  let found = 0, right = 0, asking = false;
  const ask = h('div', { class: 'hw-asked mu-ask', 'aria-live': 'polite' });
  const cv = h('canvas', { class: 'fd-sand', width: String(SAND_W), height: String(SAND_H), 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const g = cv.getContext('2d');
  const brush = h('span', { class: 'fd-brush', 'aria-hidden': 'true', html: BRUSH_PIC });
  const pos = { x: SAND_W / 2, y: SAND_H / 2 };
  const things = picks.map((id, k) => {
    const f = FOSSILS.find((q) => q.id === id)!;
    const el = h('span', { class: 'fd-fossil', 'data-fossil': id, style: `left:${(spots[k].x / SAND_W) * 100}%;top:${(spots[k].y / SAND_H) * 100}%;width:${((R * 2) / SAND_W) * 100}%;--turn:${Math.round((x.r() - 0.5) * 50)}deg`, html: f.pic });
    return { f, el, ...spots[k], out: false };
  });
  const shelf = h('div', { class: 'fd-shelf', 'aria-label': 'Found' }, ...picks.map(() => h('span', {})));
  const tray = h('div', { class: 'fd-tray', tabindex: '0', role: 'application', 'aria-label': 'Sand tray. Brush with a finger, the mouse or the arrow keys.' }, ...things.map((q) => q.el), cv, brush);
  const card = h('div', { class: 'fd-card' });
  card.hidden = true;
  x.s.main.replaceChildren(h('div', { class: 'mu-stage fd' }, ask, h('div', { class: 'fd-row' }, tray, shelf), card));

  // The sand is speckled once, then only its thickness changes
  const grain = new Uint8ClampedArray(SAND_W * SAND_H);
  for (let k = 0; k < grain.length; k++) { const n = Math.sin(k * 12.9898) * 43758.5453, i = k % SAND_W, j = (k / SAND_W) | 0; grain[k] = (n - Math.floor(n)) * 26 + 6 + Math.sin(i * 0.05 + Math.sin(j * 0.09) * 2) * 6; }
  let dirty = true;
  const img = g?.createImageData?.(SAND_W, SAND_H);
  const paint = () => {
    if (!dirty || !g || !img) return;
    dirty = false;
    // Palette sand (#D9C9A8) with lighter and darker grains
    for (let k = 0; k < grain.length; k++) { const v = grain[k] - 15; img.data[k * 4] = 217 + v; img.data[k * 4 + 1] = 201 + v; img.data[k * 4 + 2] = 168 + v; img.data[k * 4 + 3] = sand.depth[k]; }
    g.putImageData(img, 0, 0);
  };
  const place = () => { brush.style.left = `${(pos.x / SAND_W) * 100}%`; brush.style.top = `${(pos.y / SAND_H) * 100}%`; };
  let lastRasp = 0;
  const move = (nx: number, ny: number) => {
    if (asking) return;
    const a = { ...pos };
    pos.x = Math.max(0, Math.min(SAND_W, nx)); pos.y = Math.max(0, Math.min(SAND_H, ny));
    place();
    if (sand.sweep(a.x, a.y, pos.x, pos.y)) { dirty = true; const now = performance.now(); if (now - lastRasp > 170) { lastRasp = now; sfx('brush'); } }
  };
  const at = (e: PointerEvent) => { const r = tray.getBoundingClientRect(); return [((e.clientX - r.left) / (r.width || 1)) * SAND_W, ((e.clientY - r.top) / (r.height || 1)) * SAND_H] as const; };
  let down = false;
  tray.addEventListener('pointerdown', (e) => { down = true; try { tray.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } const [a, b] = at(e); pos.x = a; pos.y = b; move(a, b); });
  tray.addEventListener('pointermove', (e) => { if (down) move(...at(e)); });
  for (const n of ['pointerup', 'pointercancel']) tray.addEventListener(n, () => { down = false; });
  tray.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    move(pos.x + d[0] * 9, pos.y + d[1] * 9);
  });

  /** Five times a second is plenty to see how much is showing. */
  const look = () => {
    paint();
    if (!asking) { const q = things.find((t) => !t.out && sand.shown(t.x, t.y, R * 0.86) >= ENOUGH); if (q) pop(q); }
    if (found < things.length || asking) x.later(look, 200);
  };
  /** Between the looks, the sand itself is drawn smoothly. */
  const frame = () => { if (!x.alive()) return; paint(); requestAnimationFrame(frame); };

  function pop(q: (typeof things)[number]) {
    q.out = true; found++; asking = true;
    sand.brush(q.x, q.y, R * 1.7); dirty = true;
    q.el.classList.add('out');
    yay(q.el, true);
    shelf.children[found - 1].replaceChildren(htmlEl(q.f.pic)); shelf.children[found - 1].classList.add('on');
    if (!m.fossils?.includes(q.f.id)) { m.fossils = [...(m.fossils ?? []), q.f.id]; touchProgress(x.child.key); }
    const a = /^[aeiou]/.test(q.f.name) ? 'an' : 'a';
    const text = say('found').replace('{a}', a).replace('{fossil}', q.f.name);
    ask.textContent = text;
    if (x.young) { right++; x.answered(true, 5); show('', [], () => go(), q.f.pic); }
    else question(FOSSIL_QS[found - 1]);
    x.say(x.young ? text : `${text} ${FOSSIL_QS[found - 1].q}`);
  }
  function show(text: string, kids: HTMLElement[], next: (() => void) | null, pic?: string) {
    card.hidden = false;
    const b = next ? button({ icon: 'play', label: found < things.length ? 'Keep digging' : 'Finished!', colour: 'green', big: true, onClick: next }) : null;
    card.replaceChildren(h('span', { html: CURIO }), ...(pic ? [h('span', { class: 'fd-prize', html: pic })] : []), h('div', {}, text ? h('b', { class: 'fd-q' }, text) : '', ...kids, b ? h('div', { class: 'row' }, b) : null));
    b?.focus();
  }
  function question(q: (typeof FOSSIL_QS)[number]) {
    const t0 = performance.now();
    let tries = 0, done = false;
    const opts = shuffled(q.options.map((o, k) => {
      const b = h('button', { class: 'fr-choice', type: 'button', 'data-right': String(k === q.answer) }, o);
      b.addEventListener('click', () => {
        if (done) return;
        if (k !== q.answer) { tries++; boop(b); b.classList.add('bad'); b.setAttribute('disabled', ''); x.say('Not quite. Try again!'); if (tries >= x.plan.hintAfter) card.querySelector('[data-right="true"]')?.classList.add('glow'); return; }
        done = true; b.classList.add('good'); yay(b, !tries); if (!tries) right++;
        x.answered(!tries, (performance.now() - t0) / 1000);
        x.say(x.curio.line('quizRight')); x.later(go, 900);
      });
      return b;
    }), x.r);
    show(q.q, [h('div', { class: 'fr-choices' }, ...opts)], null);
    opts[0].focus();
  }
  function go() {
    card.hidden = true; asking = false;
    if (found < things.length) {
      // Mary Anning, once: the first time anybody digs here
      const k = first && found === 1 ? 'mary' : 'next';
      ask.textContent = say(k); x.say(say(k)); tray.focus({ preventScroll: true });
      return;
    }
    const all = (m.fossils?.length ?? 0) >= FOSSILS.length, k = all ? 'all' : 'end';
    ask.textContent = say(k); x.say(say(k));
    x.later(() => x.finish(right, things.length), isCalm() ? 1800 : 2800);
  }

  place(); paint();
  ask.textContent = say('start'); x.say(say('start')); x.s.setAgain(() => x.say(ask.textContent ?? ''));
  look(); requestAnimationFrame(frame);
  tray.focus({ preventScroll: true });
  if (location.search.includes('test')) (window as unknown as Record<string, unknown>).__dig = { spots: things.map((q) => ({ x: q.x / SAND_W, y: q.y / SAND_H, id: q.f.id })), brush: BRUSH };
}
