/** Trace a letter with a finger, starting at the dot. A sound with two letters is written one after the other. */
import { sfx } from '../../../core/audio';
import { hasRecording, playRecording } from '../../../family/recordings';
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { LETTER_PATHS, Tracer, type Pt } from '../letterPaths';
import { formKey, playSound, SETS, soundKind, type Sound } from '../phonics';
import type { GameDef, Item, Kit } from './kit';

const NS = 'http://www.w3.org/2000/svg';
const d = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
/** How far off the path a finger may be, by level: in pixels on a phone-sized letter. */
export const TOLERANCE = [32, 32, 24, 20, 20];

function traceItem(k: Kit, sd: Sound): Item {
  return (done) => {
    const { c } = k, on = k.live(), letters = [...sd.g], t0 = performance.now();
    let l = 0, st = 0, restarts = 0, tracer: Tracer | null = null, held: number | null = null, busy = false;
    const word = h('div', { class: 'ww-trace-word', 'aria-hidden': 'true' }, ...letters.map((x) => h('b', {}, x)));
    const paper = h('div', { class: `ww-paper ${soundKind(sd.g)}`, role: 'img', 'aria-label': `Trace the letter ${letters[0]}` });
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-6 -4 112 150');
    paper.append(svg);
    const phrase = async () => { const key = formKey(letters[l]); if (hasRecording(c.key, key)) { await playRecording(c.key, key); return; } await speak(l || st ? 'Now start at the dot again.' : 'Start at the dot and follow the arrow.'); };
    const ask = () => void k.talk(() => playSound(c, sd.id), phrase);
    const draw = () => {
      const L = LETTER_PATHS[letters[l]], pts = tracer!.pts, at = tracer!.at, here = pts[at], ahead = pts[Math.min(pts.length - 1, at + 5)];
      const turn = Math.atan2(ahead[1] - here[1], ahead[0] - here[0]) * 180 / Math.PI;
      svg.innerHTML = `<path class="lines" d="M-4 50H104M-4 100H104"/>${L.strokes.map((s) => `<path class="pale" d="${d(s)}"/>`).join('')}${L.strokes.slice(0, st).map((s) => `<path class="ink" d="${d(s)}"/>`).join('')}`
        + (at ? `<path class="ink" d="${d(pts.slice(0, at + 1))}"/>` : '')
        + `<g transform="translate(${here[0].toFixed(1)} ${here[1].toFixed(1)})"><circle class="dot" r="7"/>${pts.length > 3 ? `<g transform="rotate(${turn.toFixed(0)})"><path class="arrow" d="M12 0h9M17 -4.5l5 4.5-5 4.5"/></g>` : ''}</g>`;
      word.querySelectorAll('b').forEach((b, i) => b.classList.toggle('on', i <= l));
      paper.dataset.letter = letters[l]; paper.dataset.stroke = String(st);
    };
    /** The tolerance in the letter's own units, whatever size it is drawn. */
    const tol = () => Math.max(9, TOLERANCE[k.level() - 1] * 0.6);
    const begin = () => { tracer = new Tracer(LETTER_PATHS[letters[l]].strokes[st], tol()); held = null; draw(); };
    const strokeDone = () => {
      sfx('pop'); held = null; st++;
      if (st < LETTER_PATHS[letters[l]].strokes.length) { begin(); return; }
      if (l < letters.length - 1) { busy = true; tracer!.at = tracer!.pts.length - 1; draw(); k.later(() => { l++; st = 0; busy = false; begin(); void k.talk(phrase); }, 500); return; }
      busy = true;
      const ok = restarts <= 1;
      const rec = k.sound(sd.id); if (ok) rec.right++;
      k.note(ok, (performance.now() - t0) / 1000);
      paper.classList.add('done'); paper.replaceChildren(h('div', { class: `ww-tile ww-made ${soundKind(sd.g)}` }, sd.g));
      sfx('block'); k.good(paper, ok);
      void k.talk(() => playSound(c, sd.id)).then(() => k.later(() => done(ok), 700));
    };
    const check = (lifted: boolean) => { if (!busy && tracer && (tracer.part >= 0.95 || (lifted && tracer.part >= 0.85))) strokeDone(); };
    const at = (e: PointerEvent): Pt => { const b = svg.getBoundingClientRect(), z = Math.min(b.width / 112, b.height / 150) || 1; return [(e.clientX - b.left - (b.width - 112 * z) / 2) / z - 6, (e.clientY - b.top - (b.height - 150 * z) / 2) / z - 4]; };
    paper.addEventListener('pointerdown', (e) => {
      if (busy || !tracer || held !== null) return;
      e.preventDefault();
      const was = tracer.at;
      if (!tracer.down(at(e))) { svg.querySelector('.dot')?.classList.add('look'); return; }
      if (was > 0) restarts++;
      held = e.pointerId; try { paper.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ }
      draw(); check(false);
    });
    paper.addEventListener('pointermove', (e) => { if (busy || e.pointerId !== held) return; for (const q of e.getCoalescedEvents?.() ?? [e]) tracer!.move(at(q)); if (!e.getCoalescedEvents?.().length) tracer!.move(at(e)); draw(); check(false); });
    const lift = (e: PointerEvent) => { if (e.pointerId !== held) return; held = null; tracer!.up(); check(true); };
    paper.addEventListener('pointerup', lift); paper.addEventListener('pointercancel', lift);
    k.show('builder', 'trace', h('div', { class: 'ww-trace-side' }, k.guide('Start at the dot. Follow the arrow!', 'pipkin'), h('div', { class: 'ww-trace-row' }, word, k.hearBtn(ask, 'Hear the sound'))), paper);
    k.s.setAgain(ask); begin(); ask();
    // With a keyboard: space draws a bit more each time
    k.keys((e) => { if (e.key !== ' ' || busy || !tracer || !on() || (e.target as Element)?.closest?.('.btn')) return; e.preventDefault(); tracer.at = Math.min(tracer.pts.length - 1, tracer.at + Math.max(1, Math.ceil(tracer.pts.length / 6))); draw(); check(false); });
    (window as any).__wwTrace = { letter: () => letters[l], left: () => tracer!.pts.slice(tracer!.at).map(([x, y]) => { const b = svg.getBoundingClientRect(), z = Math.min(b.width / 112, b.height / 150); return [b.left + (b.width - 112 * z) / 2 + (x + 6) * z, b.top + (b.height - 150 * z) / 2 + (y + 4) * z]; }) };
  };
}

export const trace: GameDef = {
  id: 'trace', name: 'Trace it', weight: 1, most: 3,
  make(k, n) {
    // The newest set's sounds and the one before, the newest twice as often (longer words have none of their own)
    const last = SETS[k.set()].sounds.length ? k.set() : k.set() - 1, now = SETS[last].sounds, before = SETS[last - 1]?.sounds ?? [];
    const out = [...new Set(shuffled([...now, ...now, ...before], k.r))].filter((s) => [...s.g].every((x) => LETTER_PATHS[x]));
    return Array.from({ length: n }, (_, i) => traceItem(k, out[i % out.length]));
  },
};
