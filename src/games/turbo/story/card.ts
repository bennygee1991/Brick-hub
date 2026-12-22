/**
 * A Cup Week story card: who is talking on the left, one sentence, the speaker
 * and a big OK. A few made-up babble notes in their own pitch, then the words
 * (read aloud for a Little Driver; the speaker button for everyone else).
 * One tap on OK goes on, and nothing in the game waits for more than that.
 */
import { button, h } from '../../../ui/dom';
import { tune } from '../../../core/audio';
import { hush, speak } from '../../../core/speak';
import { speaker } from '../ui/say';
import { CAST, type CastId } from './cast';
import type { Line } from './beats';

const PITCH: Record<CastId, number> = { hattie: 4, dot: 11, nibbles: 14, crumb: 12, sprinkles: 16, zebra: 7, rhino: -7, toad: -5, nanny: 9 };
/** A little burst of made-up talking. */
export function babble(who: CastId, n = 5): void {
  const slow = who === 'toad';
  tune(Array.from({ length: slow ? 3 : n }, (_, i) => PITCH[who] + [0, 3, -2, 4, 1, 2][(i * 5 + n) % 6]), { step: slow ? 0.26 : 0.09, type: who === 'rhino' || slow ? 'sine' : 'triangle', volume: 0.09 });
}
export const sayAs = (who: CastId, text: string) => { void speak(text, { priority: 'now', voice: CAST[who].voice, ...(who === 'toad' ? { rate: 0.8 } : {}) }); };

export interface TellOptions {
  root: HTMLElement; lines: Line[]; portrait(who: CastId): string; little: boolean;
  /** The last card's other button, beside OK. */
  extra?: { label: string; icon: 'play' | 'star'; onClick(): void };
  onDone(): void;
}
export function tell(o: TellOptions): () => void {
  let i = 0, typing = 0, talk = 0;
  const pic = h('img', { alt: '' }) as HTMLImageElement, name = h('b', {}, ''), words = h('p', {}, '');
  const stop = () => { clearInterval(typing); clearTimeout(talk); hush(); };
  const close = () => { stop(); wrap.remove(); };
  const ok = button({ icon: 'tick', label: 'OK', colour: 'green', big: true, onClick: () => { if (++i < o.lines.length) show(); else { close(); o.onDone(); } } });
  const go = o.extra && button({ icon: o.extra.icon, label: o.extra.label, colour: 'orange', big: true, onClick: () => { close(); o.extra!.onClick(); } });
  const again = speaker(() => o.lines[i].text);
  again.addEventListener('click', (e) => { e.stopImmediatePropagation(); clearTimeout(talk); sayAs(o.lines[i].who, o.lines[i].text); }, true);
  const wrap = h('div', { class: 'panel tt-story', role: 'dialog', 'aria-label': 'Cup Week' },
    h('div', { class: `card tt-storycard ${o.little ? 'little' : ''}` }, pic, h('div', { class: 'talk', 'aria-live': 'polite' }, name, words), again, h('div', { class: 'actions' }, ...(go ? [go] : []), ok)));
  const show = () => {
    const l = o.lines[i];
    stop();
    pic.src = o.portrait(l.who); name.textContent = CAST[l.who].name;
    if (go) go.hidden = i < o.lines.length - 1;
    // The whole sentence keeps its space, so nothing jumps while it appears
    const seen = h('span', {}, ''), rest = h('span', { class: 'rest' }, l.text);
    words.replaceChildren(seen, rest); words.setAttribute('aria-label', l.text);
    let n = 0;
    typing = window.setInterval(() => { n += 2; seen.textContent = l.text.slice(0, n); rest.textContent = l.text.slice(n); if (n >= l.text.length) clearInterval(typing); }, 40);
    babble(l.who);
    if (o.little) talk = window.setTimeout(() => sayAs(l.who, l.text), 480);
  };
  o.root.append(wrap);
  show();
  (go ?? ok).focus({ preventScroll: true }); if (go?.hidden) ok.focus({ preventScroll: true });
  return close;
}
