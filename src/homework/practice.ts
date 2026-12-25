/**
 * Shared bits for the practice screens (Times Tables, Tricky Words,
 * Spellings, French): every answer counts towards today's goal and the train
 * ticket, the same as the classroom rounds; and one panel shape for them all.
 */
import { checkTicket, today, touchProgress, type Child, type Ticket } from '../family/family';
import { button, h, htmlEl, iconEl } from '../ui/dom';
import { confettiBurst, fanfare } from './celebrate';
import type { ActivityId } from './activities';
import { countAt } from './scoring';
import { hush, speak } from './speech';

export interface PracticeSummary { right: number; wrong: number; ticket: Ticket | null }

/** Counts one answer for today. Returns a new train ticket when the goal was just reached. */
export function countAnswer(c: Child, right: boolean, seconds: number, activity?: ActivityId): Ticket | null {
  const d = today(c.key);
  if (right) d.correct += 1; else d.wrong += 1;
  d.seconds += Math.min(seconds, 45);
  if (activity) countAt(c, activity);
  touchProgress(c.key);
  return checkTicket(c.key);
}

export function countRound(c: Child): Ticket | null {
  today(c.key).rounds += 1;
  touchProgress(c.key);
  return checkTicket(c.key);
}

export interface Shell {
  box: HTMLElement;
  head: HTMLElement;
  main: HTMLElement;
  /** The "say it again" button (hidden until given something to say). */
  setAgain(fn: (() => void) | null): void;
  toast(msg: string): void;
  close(): void;
}

/** A full-screen practice panel with a close button, a title and a "say it again" button. */
export function shell(parent: HTMLElement, o: { title: string; icon: string; colour: string; cls?: string; onClose: () => void; young?: boolean }): Shell {
  const box = h('div', { class: `hw-round ${o.young ? 'young' : ''} ${o.cls ?? ''}`, role: 'dialog', 'aria-label': o.title, style: `--act:${o.colour}` });
  let againFn: (() => void) | null = null;
  const again = button({ icon: 'soundOn', aria: 'Say it again', colour: 'white', round: true, onClick: () => againFn?.() });
  const close = button({ icon: 'cross', aria: 'Back to the classroom', colour: 'white', round: true, onClick: () => o.onClose() });
  const head = h('div', { class: 'hw-head' }, close, h('div', { class: 'hw-title' }, htmlEl(o.icon), h('b', {}, o.title)), h('div', { class: 'spacer' }), again);
  const main = h('div', { class: 'hw-main' });
  box.append(head, main);
  parent.append(box);
  again.style.visibility = 'hidden';
  return {
    box, head, main,
    setAgain(fn) { againFn = fn; again.style.visibility = fn ? '' : 'hidden'; },
    toast(msg) { const t = h('div', { class: 'hw-toast', role: 'status' }, iconEl('star'), msg); box.append(t); setTimeout(() => t.remove(), 2600); },
    close() { hush(); box.remove(); },
  };
}

/** The end-of-round card: stars, a headline, Back and Again. */
export function endCard(s: Shell, o: { right: number; total: number; headline?: string; extra?: HTMLElement | null; ticket: Ticket | null; /** A ticket came from this very round, so the way on is Back (when left out: any ticket). */ ticketJustNow?: boolean; onBack: () => void; onAgain?: () => void }): void {
  const stars = h('div', { class: 'hw-stars' });
  for (let i = 0; i < Math.min(o.right, 30); i++) { const st = iconEl('star'); st.style.animationDelay = `${i * 0.08}s`; stars.append(st); }
  const headline = o.headline ?? (o.right === o.total ? 'Every one right!' : o.right >= o.total / 2 ? 'Brilliant work!' : 'Good practice!');
  const back = button({ icon: 'home', label: 'Back', colour: 'blue', big: true, onClick: o.onBack });
  const again = o.onAgain && !(o.ticketJustNow ?? !!o.ticket) ? button({ icon: 'again', label: 'Again', colour: 'green', big: true, onClick: o.onAgain }) : null;
  s.main.replaceChildren(h('div', { class: 'hw-end' }, h('div', { class: 'hw-big' }, headline), stars, o.extra ?? null, h('div', { class: 'row' }, back, again)));
  if (o.right > 0) confettiBurst(s.box, { amount: 50 });
  fanfare('part');
  void speak(o.right === o.total ? 'Every one right! Amazing!' : headline);
  back.focus();
}

/** Shuffles a copy. */
export function shuffled<T>(xs: T[], r: () => number = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
