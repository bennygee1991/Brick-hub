/**
 * Your courier company (Stage 8), in the Courier Office inside Comet Central:
 * your rank, Courier HQ's upgrades, and the computer pilots you hire to fly
 * trips in your other ships while you play. Every change goes through the
 * wallet (the home server checks it, with the server's own clock).
 */
import { sfx, tune } from '../../core/audio';
import { button, h } from '../../ui/dom';
import type { CometBank } from './economy/bank';
import {
  type RegionKey, HIRE_RANK, HQ, HQ_PARTS, PILOTS, RANKS, REGION_REP, STOPS, TRIP_STOPS, pilotById, rankOf, shipById, tripPlan,
  type CometWallet, type HqPart, type PilotDef, type StopId,
} from './economy/rules';
import { CREDIT_ICON, REP_ICON } from './cargo';
import { FACES } from './hud';
import { hullIcon } from './showroom';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

/** The hired pilots' faces (the owl and the penguin are the galaxy's own). */
export const PILOT_FACES: Record<string, string> = {
  badger: svg('<circle cx="32" cy="34" r="22" fill="#CBD5E1"/><path d="M14 22q18-14 36 0l-6 14H20z" fill="#2F3B52"/><path d="M29 14h6v26h-6z" fill="#fff"/><circle cx="24" cy="36" r="4" fill="#2F3B52"/><circle cx="40" cy="36" r="4" fill="#2F3B52"/><ellipse cx="32" cy="46" rx="5" ry="3.5" fill="#2F3B52"/><path d="M27 52q5 4 10 0" stroke="#2F3B52" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
  get owl() { return FACES.owl; },
  get penguin() { return FACES.penguin; },
  tortoise: svg('<ellipse cx="32" cy="46" rx="26" ry="12" fill="#5DB143"/><path d="M14 44q18-16 36 0" fill="#86CC63" stroke="#5DB143" stroke-width="3"/><circle cx="32" cy="26" r="14" fill="#86CC63"/><circle cx="26" cy="24" r="3.5" fill="#2F3B52"/><circle cx="38" cy="24" r="3.5" fill="#2F3B52"/><path d="M26 32q6 5 12 0" stroke="#2F3B52" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
};
/** "Computer pilot": a little robot head, the same idea as Turbo Town's computer drivers. */
export const BOT_BADGE = svg('<rect x="14" y="20" width="36" height="30" rx="8" fill="#94A3B8"/><rect x="29" y="8" width="6" height="12" fill="#94A3B8"/><circle cx="32" cy="8" r="5" fill="#FFD84D"/><circle cx="25" cy="34" r="5" fill="#BFE6FF"/><circle cx="39" cy="34" r="5" fill="#BFE6FF"/><rect x="24" y="42" width="16" height="4" rx="2" fill="#66768D"/>');
export const HQ_ICONS: Record<HqPart, string> = {
  bays: svg('<path d="M6 28l26-16 26 16v28H6z" fill="#BFE6FF" stroke="#3B5BDB" stroke-width="3"/><rect x="14" y="34" width="14" height="22" rx="2" fill="#fff"/><rect x="36" y="34" width="14" height="22" rx="2" fill="#fff"/><path d="M21 38v10M43 38v10" stroke="#3B5BDB" stroke-width="3" stroke-linecap="round"/>'),
  office: svg('<rect x="10" y="30" width="44" height="8" rx="3" fill="#D9A066"/><path d="M14 38v18M50 38v18" stroke="#A86B3C" stroke-width="4"/><rect x="20" y="8" width="24" height="22" rx="3" fill="#fff" stroke="#3BA7E8" stroke-width="3"/><path d="M25 15h14M25 21h10" stroke="#3BA7E8" stroke-width="3" stroke-linecap="round"/>'),
  lounge: svg('<rect x="8" y="30" width="48" height="16" rx="6" fill="#F2729B"/><rect x="8" y="22" width="10" height="24" rx="5" fill="#F2729B"/><rect x="46" y="22" width="10" height="24" rx="5" fill="#F2729B"/><path d="M14 46v8M50 46v8" stroke="#F2729B" stroke-width="4"/><path d="M28 10q4 4 0 8M36 10q4 4 0 8" stroke="#94A3B8" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
};
/** Rank badges: more stars the higher you go. */
export function rankBadge(index: number): string {
  const n = index + 1;
  const stars = Array.from({ length: n }, (_, i) => {
    const a = Math.PI + (Math.PI * (i + 1)) / (n + 1);
    const x = 32 + Math.cos(a) * 20, y = 34 + Math.sin(a) * 20;
    return `<path transform="translate(${x - 6} ${y - 6}) scale(.38)" d="M16 0l5 10 11 1.5-8 8 2 11-10-5.5-10 5.5 2-11-8-8L11 10z" fill="#FFD84D" stroke="#F5A524" stroke-width="2"/>`;
  }).join('');
  const ring = ['#94A3B8', '#2EC4B6', '#3BA7E8', '#8B5CF6', '#F2729B', '#FFD84D'][index] ?? '#94A3B8';
  return svg(`<circle cx="32" cy="36" r="18" fill="#fff" stroke="${ring}" stroke-width="6"/><path d="M24 36l6 6 11-12" stroke="${ring}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${stars}`);
}

const mmss = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.max(0, Math.floor(secs % 60))).padStart(2, '0')}`;
const money = (n: number) => h('span', { class: 'cc-money' }, h('span', { html: CREDIT_ICON }), h('b', {}, String(n)));

export interface CompanyOpts {
  bank: CometBank;
  name: string;
  /** Pictures for places (planets and worlds). */
  stopIcon: (id: StopId) => string;
  say: (line: string) => void;
  onDone: () => void;
  /** For tests: the clock (the wallet's own keeper decides when a trip is back). */
  now?: () => number;
  /** The face on each thank-you stamp, oldest first, and the pictures of the worlds. */
  stamps: string[];
  worldIcon: (id: RegionKey) => string;
  worldName: (id: RegionKey) => string;
  /** Little Courier: just the card with what they have done, no ranks, headquarters or pilots. */
  simple?: boolean;
}

/** The next thing thank-you stamps open: a world, or a new rank. */
export function nextUnlock(rep: number): { at: number; from: number; region?: RegionKey; rank?: number } | null {
  const all = [
    ...(Object.keys(REGION_REP) as RegionKey[]).map((region) => ({ at: REGION_REP[region], region, rank: undefined })),
    ...RANKS.map((r, rank) => ({ at: r.rep, region: undefined, rank })),
  ].sort((a, b) => a.at - b.at || (a.region ? -1 : 1));
  const next = all.find((x) => x.at > rep);
  return next ? { ...next, from: Math.max(0, ...all.filter((x) => x.at <= rep).map((x) => x.at)) } : null;
}

/** The stamp card: a row of slots, filled with the faces of the people you helped, and what opens at the end of it. */
export function stampCard(o: Pick<CompanyOpts, 'stamps' | 'worldIcon' | 'worldName'>, rep: number): HTMLElement {
  const next = nextUnlock(rep);
  const to = next?.at ?? rep, from = Math.max(next?.from ?? 0, to - 10, 0);
  const left = to - rep;
  const what = !next ? '' : next.region ? `${o.worldName(next.region)} opens here!` : `${RANKS[next.rank!].name}!`;
  return h('section', { class: 'cc-stamps', 'aria-label': `Stamp card: ${rep} thank-you ${rep === 1 ? 'stamp' : 'stamps'}. ${next ? `${left} more: ${what}` : ''}` },
    h('p', { class: 'head' }, h('span', { html: REP_ICON }), h('b', {}, String(rep)), 'Thank-you Stamps'),
    h('div', { class: 'slots' }, ...Array.from({ length: to - from }, (_, i) => {
      const n = from + i, got = n < rep;
      return h('span', { class: `slot${got ? ' got' : ''}`, html: got ? o.stamps[n % Math.max(1, o.stamps.length)] ?? '' : '' });
    }), next ? h('span', { class: 'prize' }, h('span', { class: 'pic', html: next.region ? o.worldIcon(next.region) : rankBadge(next.rank!) }), h('small', {}, what)) : ''));
}

type Tab = 'card' | 'hq' | 'crew';

/** The Courier Office: your rank, Courier HQ and your crew. Returns a function that closes it. */
export function openCompany(parent: HTMLElement, o: CompanyOpts, extraCard: () => HTMLElement): () => void {
  const now = o.now ?? Date.now;
  const card = h('div', { class: 'card event-card comet-card comet-office comet-company', role: 'dialog', 'aria-label': 'Courier Office' });
  const panel = h('div', { class: 'panel' }, card);
  card.style.background = 'linear-gradient(180deg, #FFF4DC, #FFF8EC 55%)';
  let tab: Tab = 'card';
  let busy = false;
  const tabs = h('div', { class: 'cc-tabs', role: 'tablist' });
  const body = h('div', { class: 'cc-body' });
  const wallet = h('span', { class: 'comet-wallet' });
  card.append(h('div', { class: 'comet-card-head' }, h('span', { class: 'pic', html: HQ_ICONS.office }), h('h2', {}, 'Courier Office'), wallet), tabs, body);
  const close = () => { clearInterval(timer); offWallet(); panel.remove(); };
  card.append(h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', aria: 'Back', colour: 'white', big: true, onClick: () => { sfx('tap'); close(); o.onDone(); } })));

  const TABS: [Tab, string, string][] = [['card', 'My card', rankBadge(0)], ['hq', 'Courier HQ', HQ_ICONS.bays], ['crew', 'Pilots', BOT_BADGE]];
  function drawTabs() {
    const w = o.bank.wallet;
    tabs.replaceChildren(...(o.simple ? [] : TABS).map(([id, label, pic]) => {
      const b = h('button', { class: `cc-tab${tab === id ? ' on' : ''}`, type: 'button', role: 'tab', 'aria-selected': String(tab === id) },
        h('span', { html: id === 'card' ? rankBadge(rankOf(w.rep).index) : pic }), h('span', {}, label));
      b.addEventListener('click', () => { sfx('tap'); tab = id; draw(); });
      return b;
    }));
    wallet.replaceChildren(h('span', { html: CREDIT_ICON }), h('b', {}, String(w.credits)), h('span', { html: REP_ICON }), h('b', {}, String(w.rep)));
    wallet.setAttribute('aria-label', `${w.credits} tokens, ${w.rep} thank-you stamps`);
  }

  async function act(fn: () => Promise<{ error: string } | { paid: number; limited: boolean }>, ok: (r: { paid: number; limited: boolean }) => void) {
    if (busy) return;
    busy = true;
    const r = await fn();
    busy = false;
    if ('error' in r) {
      sfx('boing');
      o.say(r.error === 'offline' ? 'I can’t reach the home computer right now. Try again in a moment.' : r.error.endsWith('.') ? r.error : `${r.error}.`);
    } else ok(r);
    draw();
  }

  // ---------------------------------------------------------------- my card
  function drawCard() {
    const w = o.bank.wallet;
    const rk = rankOf(w.rep);
    if (o.simple) { body.append(stampCard(o, w.rep), extraCard()); return; }
    body.append(h('div', { class: 'comet-rank' },
      h('span', { class: 'pic', html: rankBadge(rk.index) }),
      h('div', {}, h('b', {}, o.name), h('span', {}, rk.name),
        h('span', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(rk.progress * 100)), 'aria-label': rk.next ? `${rk.toNext} more thank-you stamps to ${rk.next}` : 'Top rank' }, h('i', { style: `width:${Math.round(rk.progress * 100)}%` })),
        h('small', { class: 'cc-next' }, ...(rk.next ? [h('span', { html: REP_ICON }), `${rk.toNext} more to ${rk.next}`] : ['Top rank! The whole galaxy knows your name.'])))));
    body.append(stampCard(o, w.rep));
    // The ladder: every rank, with yours lit up
    body.append(h('ol', { class: 'cc-ladder', 'aria-label': 'Courier ranks' }, ...RANKS.map((r, i) => h('li', { class: i < rk.index ? 'got' : i === rk.index ? 'now' : '', 'aria-label': `${r.name}${i <= rk.index ? '' : `, at ${r.rep} thank-you stamps`}` },
      h('span', { class: 'pic', html: rankBadge(i) }), h('span', { class: 'n' }, r.name), i > rk.index ? h('small', {}, h('span', { html: REP_ICON }), String(r.rep)) : ''))));
    body.append(extraCard());
  }

  // ---------------------------------------------------------------- Courier HQ
  function drawHq() {
    const w = o.bank.wallet;
    const rk = rankOf(w.rep).index;
    body.append(h('p', { class: 'comet-board-note' }, 'Grow Courier HQ with your tokens. Higher ranks open bigger upgrades.'));
    const grid = h('div', { class: 'cc-hq' });
    for (const part of HQ_PARTS) {
      const def = HQ[part];
      const lv = w.hq[part];
      const top = lv >= 3;
      const needRank = top ? 0 : def.rank[lv - 1];
      const cost = top ? 0 : def.cost[lv - 1];
      const can = !top && rk >= needRank && w.credits >= cost;
      const pips = h('span', { class: 'pips', 'aria-hidden': 'true' }, ...[1, 2, 3].map((n) => h('i', { class: n <= lv ? 'on' : '' })));
      const b = button({
        icon: top ? 'tick' : 'plus', label: top ? 'Top level' : rk < needRank ? 'Locked' : 'Upgrade', colour: can ? 'green' : 'white',
        aria: top ? `${def.name} is at the top level` : rk < needRank ? `${def.name}: needs the rank ${RANKS[needRank].name}` : `Upgrade ${def.name} for ${cost} tokens`,
        onClick: () => {
          if (top) { o.say(`${def.name} is as big as it gets!`); return; }
          if (rk < needRank) { sfx('boing'); o.say(`Reach ${RANKS[needRank].name} to build that. Cargo contracts earn thank-you stamps!`); return; }
          if (w.credits < cost) { sfx('boing'); o.say(`That needs ${cost} tokens. Keep delivering!`); return; }
          act(() => o.bank.company({ op: 'hq', part }), () => { sfx('coin'); tune([0, 4, 7, 12], { step: 0.08, volume: 0.08 }); o.say(`${def.name} upgraded! ${def.does[lv as 1 | 2]}.`); });
        },
      });
      if (!can && !top) b.classList.add('waiting');
      grid.append(h('div', { class: 'cc-part' },
        h('span', { class: 'pic', html: HQ_ICONS[part] }),
        h('b', {}, def.name), pips,
        h('span', { class: 'now' }, def.does[lv - 1]),
        top ? h('span', { class: 'next' }, 'Top level') : h('span', { class: 'next' }, '→ ', def.does[lv as 1 | 2]),
        top ? '' : money(cost),
        !top && rk < needRank ? h('span', { class: 'need' }, h('span', { class: 'pic', html: rankBadge(needRank) }), RANKS[needRank].name) : '',
        b));
    }
    body.append(grid);
  }

  // ---------------------------------------------------------------- pilots
  let choosing: { pilot: PilotDef; ship?: string } | null = null;
  function drawCrew() {
    const w = o.bank.wallet;
    const rk = rankOf(w.rep).index;
    if (choosing) return drawSend(choosing);
    const hired = Object.keys(w.crew).length;
    body.append(h('p', { class: 'comet-board-note' },
      rk < HIRE_RANK ? `Reach ${RANKS[HIRE_RANK].name} to hire pilots. They fly your other ships on trips and bring back tokens.`
        : `Computer pilots fly your other ships while you play. Room for ${w.hq.bays} ${w.hq.bays === 1 ? 'pilot' : 'pilots'} (${hired} hired).`));
    const grid = h('div', { class: 'cc-crew' });
    for (const p of PILOTS) {
      const m = w.crew[p.id];
      const tile = h('div', { class: `cc-pilot${m ? ' hired' : ''}` },
        h('span', { class: 'face', html: PILOT_FACES[p.animal] }),
        h('span', { class: 'bot', html: BOT_BADGE, title: 'Computer pilot' }),
        h('b', {}, p.name), h('span', { class: 'tagline' }, 'Computer pilot'),
        h('small', {}, p.blurb));
      if (!m) {
        const full = hired >= w.hq.bays;
        const can = rk >= HIRE_RANK && !full && w.credits >= p.cost;
        const b = button({ icon: 'helper', label: 'Hire', colour: can ? 'green' : 'white', aria: `Hire ${p.name}, a computer pilot, for ${p.cost} tokens`, onClick: () => {
          if (rk < HIRE_RANK) { sfx('boing'); o.say(`Reach ${RANKS[HIRE_RANK].name} first, Captain!`); return; }
          if (full) { sfx('boing'); o.say('No room! Build more fleet bays at Courier HQ.'); return; }
          if (w.credits < p.cost) { sfx('boing'); o.say(`${p.name} costs ${p.cost} tokens.`); return; }
          act(() => o.bank.company({ op: 'hire', pilot: p.id }), () => { sfx('cheer'); o.say(`${p.name} joins your crew! Send them on a trip in one of your other ships.`); });
        } });
        if (!can) b.classList.add('waiting');
        tile.append(money(p.cost), b);
      } else if (!m.trip) {
        tile.append(h('span', { class: 'state' }, `${m.trips} ${m.trips === 1 ? 'trip' : 'trips'} flown`),
          button({ icon: 'play', label: 'Send', colour: 'green', aria: `Send ${p.name} on a trip`, onClick: () => { sfx('tap'); choosing = { pilot: p }; draw(); } }));
      } else {
        const left = m.trip.secs - (now() - m.trip.started) / 1000;
        const back = left <= 0;
        tile.append(h('span', { class: 'state trip' }, h('span', { class: 'ship', html: hullIcon(m.trip.ship) }), '→', h('span', { class: 'pl', html: o.stopIcon(m.trip.to) }),
          back ? h('b', {}, 'Back!') : h('b', { class: 'clock', 'data-until': String(m.trip.started + m.trip.secs * 1000) }, mmss(left))));
        const b = button({ icon: 'tick', label: back ? 'Collect' : 'Flying…', colour: back ? 'green' : 'white', aria: back ? `Collect ${p.name}'s pay, ${m.trip.pay} tokens` : `${p.name} is flying to ${STOPS[m.trip.to].name}`, onClick: () => {
          if (!back) { o.say(`${p.name} is still flying to ${STOPS[m.trip!.to].name}.`); return; }
          act(() => o.bank.company({ op: 'collect', pilot: p.id }), (r) => { sfx('coin'); tune([0, 4, 7, 12, 16], { step: 0.07, volume: 0.09 }); o.say(r.limited ? `${p.name} is back! That’s lots of tokens today! More tomorrow.` : `${p.name} is back with ${r.paid} tokens!`); });
        } });
        if (!back) b.classList.add('waiting');
        tile.append(money(m.trip.pay), b);
      }
      grid.append(tile);
    }
    body.append(grid);
  }

  /** Pick a ship, then a place, then off they go. */
  function drawSend(c: { pilot: PilotDef; ship?: string }) {
    const w = o.bank.wallet;
    const busyShips = new Set(Object.values(w.crew).map((m) => m.trip?.ship).filter(Boolean));
    const free = Object.keys(w.ships).filter((id) => id !== w.active && !busyShips.has(id));
    body.append(h('div', { class: 'cc-send-head' }, h('span', { class: 'face', html: PILOT_FACES[c.pilot.animal] }), h('b', {}, c.pilot.name)));
    if (!c.ship) {
      if (!free.length) {
        body.append(h('p', { class: 'comet-board-note' }, Object.keys(w.ships).length < 2
          ? 'You need a second ship for a pilot to fly. Buy one in the Showroom!'
          : 'All your other ships are out flying. Fly a different ship yourself, or wait for one to come back.'));
      } else {
        body.append(h('p', { class: 'comet-board-note' }, `Which ship will ${c.pilot.name} fly?`));
        body.append(h('div', { class: 'cc-pick' }, ...free.map((id) => {
          const b = h('button', { class: 'cc-choice', type: 'button', 'aria-label': shipById(id)!.name }, h('span', { html: hullIcon(id) }), h('span', {}, shipById(id)!.name));
          b.addEventListener('click', () => { sfx('tap'); choosing = { ...c, ship: id }; draw(); });
          return b;
        })));
      }
    } else {
      body.append(h('p', { class: 'comet-board-note' }, `Where to? Longer trips pay more.`));
      body.append(h('div', { class: 'cc-pick places' }, ...TRIP_STOPS.map((to) => {
        const open = w.rep >= REGION_REP[STOPS[to].region];
        const plan = tripPlan(w, c.pilot, c.ship!, to);
        const b = h('button', { class: `cc-choice${open ? '' : ' locked'}`, type: 'button', 'aria-label': open ? `${STOPS[to].name}: ${Math.round(plan.secs / 60)} minutes, ${plan.pay} tokens` : `${STOPS[to].name}: needs ${REGION_REP[STOPS[to].region]} thank-you stamps` },
          h('span', { html: o.stopIcon(to) }), h('span', {}, STOPS[to].name),
          open ? h('small', {}, `${mmss(plan.secs)} · `, money(plan.pay)) : h('small', {}, h('span', { html: REP_ICON }), String(REGION_REP[STOPS[to].region])));
        b.addEventListener('click', () => {
          if (!open) { sfx('boing'); o.say('That world isn’t open yet. Collect more thank-you stamps!'); return; }
          const pilot = c.pilot, ship = c.ship!;
          act(() => o.bank.company({ op: 'send', pilot: pilot.id, ship, to }), () => { choosing = null; sfx('sparkle'); o.say(`${pilot.name} is off to ${STOPS[to].name}! Back in about ${Math.max(1, Math.round(plan.secs / 60))} minutes.`); });
        });
        return b;
      })));
    }
    body.append(h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', aria: 'Back to your pilots', colour: 'white', onClick: () => { sfx('tap'); choosing = c.ship ? { pilot: c.pilot } : null; draw(); } })));
  }

  function draw() {
    drawTabs();
    body.replaceChildren();
    if (tab === 'card') drawCard(); else if (tab === 'hq') drawHq(); else drawCrew();
  }
  // Trip clocks count down; a trip that's back redraws so Collect lights up
  const timer = setInterval(() => {
    let back = false;
    body.querySelectorAll<HTMLElement>('.clock[data-until]').forEach((el) => {
      const left = (Number(el.dataset.until) - now()) / 1000;
      if (left <= 0) back = true; else el.textContent = mmss(left);
    });
    if (back) draw();
  }, 1000);
  const offWallet = o.bank.onChange(() => { if (!busy) draw(); });
  draw();
  parent.append(panel);
  return close;
}

/** Trips that are back, for a nudge when you come inside. */
export function tripsBack(w: CometWallet, at = Date.now()): string[] {
  return Object.entries(w.crew).filter(([, m]) => m.trip && at - m.trip.started >= m.trip.secs * 1000).map(([id]) => pilotById(id)!.name);
}
