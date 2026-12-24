/** Tumbledown Tower: the cards in Cellar Camp (Mrs Teacup's shop, Bramble's anvil, the Charm Book). */
import { sfx } from '../../core/audio';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import { h } from '../../ui/dom';
import { charmIcon, el, EMBER, FACES, FLAME, LOCKED_CHARM, PUFF, DASH } from './hud';
import { buyHat, buyUpgrade, charm, CHARMS, HATS, upgradeCost, UPGRADES, type HatId, type UpgradeId } from './rules';
import type { Session } from './session';

// ---------------------------------------------------------------- camp panels

export const UPGRADE_ICONS: Record<UpgradeId, string> = {
  hearts: FLAME, puff: PUFF, dash: DASH,
  anvil: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><rect x="22" y="36" width="20" height="16" rx="3" fill="#66768D"/><path d="M8 24h40l10 6H48v8H14q-6-6-6-14z" fill="#66768D"/><circle cx="46" cy="14" r="6" fill="#FFD84D"/></svg>`,
};
export const HAT_ICONS: Record<HatId, string> = {
  party: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M32 6l16 46H16z" fill="#2EC4B6"/><circle cx="32" cy="6" r="5" fill="#FFD84D"/><path d="M22 36l20-6M19 46l26-7" stroke="#F2729B" stroke-width="4"/></svg>`,
  bow: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M32 32L10 18v28zM32 32l22-14v28z" fill="#F2729B"/><circle cx="32" cy="32" r="7" fill="#F2729B"/></svg>`,
  flower: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return `<circle cx="${32 + Math.cos(a) * 14}" cy="${32 + Math.sin(a) * 14}" r="10" fill="#fff" stroke="#CBD5E1" stroke-width="2"/>`; }).join('')}<circle cx="32" cy="32" r="9" fill="#FFD84D"/></svg>`,
  wizard: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><ellipse cx="32" cy="52" rx="26" ry="6" fill="#5B3FA8"/><path d="M20 50L36 6l10 44z" fill="#5B3FA8"/><circle cx="34" cy="30" r="4" fill="#FFF1A8"/></svg>`,
  crown: `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M8 48V18l12 12 12-18 12 18 12-12v30z" fill="#FFD84D" stroke="#D9A066" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="38" r="5" fill="#E5484D"/></svg>`,
};

export function panelShell(s: Session, face: string, title: string) {
  const card = h('div', { class: 'card tower-shop-card', role: 'dialog', 'aria-label': title });
  const wrap = h('div', { class: 'panel tower-shop' }, card);
  const embers = h('span', { class: 'pill tower-embers' }, el(EMBER), h('b', {}, String(s.save.embers)));
  const close = h('button', { class: 'btn round grey', type: 'button', 'aria-label': 'Close' }, el(`<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg"><path d="M18 18l28 28M46 18L18 46" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>`));
  close.addEventListener('click', () => { sfx('tap'); wrap.remove(); });
  card.append(h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, el(FACES[face]), h('h2', {}, title)), embers, close));
  s.root.append(wrap);
  const setEmbers = () => { (embers.querySelector('b') as HTMLElement).textContent = String(s.save.embers); s.hud.embers(s.save.embers); };
  return { card, wrap, setEmbers };
}

export function shake(b: HTMLElement) { sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }

export function shopPanel(s: Session) {
  const { card, setEmbers } = panelShell(s, 'teacup', 'Mrs Teacup');
  s.hud.say('teacup', 'Hello, dear! Embers for treats. You keep them forever.', 3200);
  const grid = h('div', { class: 'tower-grid' });
  const draw = () => {
    grid.replaceChildren();
    for (const u of UPGRADES) {
      const cost = upgradeCost(s.save, u.id);
      const lvl = s.save.upgrades[u.id];
      const b = h('button', { class: `tower-tile${cost === null ? ' owned' : s.save.embers < cost ? ' cant' : ''}`, type: 'button', 'aria-label': `${u.name}${cost === null ? ', got it' : `, ${cost} embers`}` },
        h('span', { class: `pic up-${u.id}`, html: UPGRADE_ICONS[u.id] }), h('b', {}, u.name),
        h('span', { class: 'dots' }, ...u.costs.map((_, i) => h('i', { class: i < lvl ? 'on' : '' }))),
        cost === null ? h('span', { class: 'cost done' }, el(FLAME)) : h('span', { class: 'cost' }, el(EMBER), String(cost)));
      b.addEventListener('click', () => {
        if (cost === null) return;
        if (!buyUpgrade(s.save, u.id)) { shake(b); return; }
        sfx('coin'); setEmbers(); draw();
        town.report({ game: 'tower', event: 'upgrade_bought', data: { upgrade: u.id } }, s.profile);
      });
      grid.append(b);
    }
    for (const hat of HATS) {
      const own = s.save.hats.includes(hat.id);
      const on = s.save.hat === hat.id;
      const b = h('button', { class: `tower-tile hat${own ? ' owned' : s.save.embers < hat.cost ? ' cant' : ''}${on ? ' on' : ''}`, type: 'button', 'aria-label': `${hat.name}${own ? (on ? ', wearing' : ', tap to wear') : `, ${hat.cost} embers`}` },
        h('span', { class: 'pic', html: HAT_ICONS[hat.id] }), h('b', {}, hat.name),
        own ? h('span', { class: 'cost done' }, on ? 'On!' : 'Wear') : h('span', { class: 'cost' }, el(EMBER), String(hat.cost)));
      b.addEventListener('click', () => {
        if (!buyHat(s.save, hat.id)) { shake(b); return; }
        sfx(own ? 'tap' : 'coin'); setEmbers(); s.wick.setHat(s.save.hat); draw();
      });
      grid.append(b);
    }
  };
  draw();
  card.append(grid);
}

export function anvilPanel(s: Session) {
  const { card } = panelShell(s, 'bramble', 'Bramble');
  if (s.save.upgrades.anvil < 1) {
    s.hud.say('bramble', 'My anvil needs fixing! Ask Mrs Teacup. Then I can give you a charm to start with.', 4200);
    card.append(h('div', { class: 'tower-empty' }, el(UPGRADE_ICONS.anvil), el(FACES.teacup)));
    return;
  }
  if (!s.save.found.length) {
    s.hud.say('bramble', 'Find charms in the tower, and I can make you one to start with!', 3800);
    card.append(h('div', { class: 'tower-empty' }, el(LOCKED_CHARM), el(UPGRADE_ICONS.anvil)));
    return;
  }
  s.hud.say('bramble', 'Pick a charm to start every climb with!', 3000);
  const grid = h('div', { class: 'tower-grid charms' });
  const draw = () => {
    grid.replaceChildren();
    for (const id of s.save.found) {
      const c = charm(id);
      const b = h('button', { class: `tower-tile charm${s.save.starter === id ? ' on' : ''}`, type: 'button', 'aria-label': `${c.name}: ${c.says}` }, h('span', { class: 'pic', html: charmIcon(id) }), h('b', {}, c.name));
      b.addEventListener('click', () => { sfx('gear'); s.save.starter = s.save.starter === id ? null : id; commit(); draw(); });
      grid.append(b);
    }
  };
  draw();
  card.append(grid);
}

export function bookPanel(s: Session) {
  const { card } = panelShell(s, 'wick', `Charm Book ${s.save.found.length} / ${CHARMS.length}`);
  const grid = h('div', { class: 'tower-grid book' });
  for (const c of CHARMS) {
    const got = s.save.found.includes(c.id);
    grid.append(h('div', { class: `tower-tile charm${got ? '' : ' cant'}`, 'aria-label': got ? `${c.name}: ${c.says}` : 'Not found yet' },
      h('span', { class: 'pic', html: got ? charmIcon(c.id) : LOCKED_CHARM }), got ? h('b', {}, c.name) : null, got ? h('span', { class: 'says' }, c.says) : null));
  }
  card.append(grid);
}
