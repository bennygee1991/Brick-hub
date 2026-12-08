/**
 * The ticket clock in Brick Town: a small station clock in the corner that
 * empties as the ticket is used (a clock face, not numbers, for the youngest).
 * Time only counts while Brick Town is open on screen. At 5 minutes the
 * conductor waves; at 0 the current level is allowed to finish, then it's
 * "All aboard for Homework Hub!".
 */
import { h, htmlEl } from '../ui/dom';
import { activeTickets, child, hasTicket, ruleNow, ticketSeconds, useTicketTime, type ChildKey } from './family';
import { clockFace } from './train';
import { TICKET_ICON } from './art';

export interface TicketClock {
  /** True once the ticket ran out while it was running (time to go back). */
  readonly out: boolean;
  dispose(): void;
}

export interface TicketClockOpts {
  child: ChildKey;
  onFiveMinutes(): void;
  onOut(): void;
}

/** Only runs when the rule is On or Gentle and there is a ticket. Off: no clock at all. */
export function ticketClock(parent: HTMLElement, o: TicketClockOpts): TicketClock {
  const c = child(o.child);
  const young = !!c && (c.yearGroup === 'R' || c.yearGroup === '1');
  const badge = h('div', { class: 'ticket-badge', role: 'timer', 'aria-live': 'off' });
  parent.append(badge);
  let out = false;
  let warned = false;
  let last = performance.now();
  const full = () => Math.max(1, (activeTickets(o.child)[0]?.minutes ?? 30) * 60);
  const draw = () => {
    const left = ticketSeconds(o.child);
    const rule = ruleNow(o.child);
    badge.style.display = rule === 'off' || (!left && !out) ? 'none' : '';
    const frac = left / full();
    badge.classList.toggle('low', left > 0 && left <= 300);
    badge.classList.toggle('gold', rule === 'gentle');
    badge.replaceChildren(htmlEl(TICKET_ICON), htmlEl(clockFace(out ? 0 : Math.min(1, frac))), young ? '' : h('span', {}, out ? '0' : `${Math.ceil(left / 60)}`), young ? '' : h('small', {}, 'min'));
    badge.setAttribute('aria-label', `Train ticket: ${Math.ceil(left / 60)} minutes left`);
  };
  draw();
  const timer = window.setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    if (document.hidden || out) return;
    if (ruleNow(o.child) === 'off' || !hasTicket(o.child)) { draw(); return; }
    const left = useTicketTime(o.child, dt);
    if (!warned && left > 0 && left <= 300) { warned = true; o.onFiveMinutes(); }
    if (left <= 0) { out = true; draw(); o.onOut(); return; }
    draw();
  }, 5000);
  const onVis = () => { last = performance.now(); };
  document.addEventListener('visibilitychange', onVis);
  return {
    get out() { return out; },
    dispose() { clearInterval(timer); document.removeEventListener('visibilitychange', onVis); badge.remove(); },
  };
}
