import { batterySaver } from '../core/engine';
/**
 * Grown-ups area, behind a hold-for-3-seconds button: play report (copy as
 * text), daily time limit, sound, graphics, and player management.
 */
import { applyCalm, calmOf } from '../core/calm';
import { setPlayerCalm } from '../family/calmLink';
import { DIFFICULTY_NAMES, DIFFICULTY_ORDER, difficultyOf, tapJumpOf } from '../core/difficulty';
import { musicOn, setMusicOn } from '../core/music';
import { isMuted, setMuted } from '../core/audio';
import { gameEntry } from '../core/game';
import { removePlayer } from '../core/profiles';
import { secondsPlayedOn } from '../core/rewards';
import { commit, getSave } from '../core/state';
import { LIMIT_CHOICES, addExtra, secondsLeft } from '../core/timelimit';
import type { Profile } from '../core/types';
import { avatarIcon } from '../ui/avatarIcon';
import { button, h, htmlEl, toast } from '../ui/dom';
import { fam } from '../family/family';
import { grownupsGate } from '../family/gate';
import { clicketyRows } from './clicketyStage';
import { familySettings, homeworkReport } from '../family/settingsPanel';

const GAME_NAMES: Record<string, string> = {
  bolt: "Bolt's Big Rescue", tower: 'Tumbledown Tower', comet: 'Comet Couriers', turbo: 'Turbo Town',
  hollow: 'Pebble Hollow', blocks: 'Block Builder', dream: 'Dream House', dragon: "Dragon's Secret",
  bobbin: 'Bobbin and the Moonscale Door', clickety: 'Clickety Junction',
};
const gameName = (id: string) => GAME_NAMES[id] ?? gameEntry(id as any)?.name ?? id;
const mins = (s: number) => (s < 60 ? `${s}s` : `${Math.round(s / 60)} min`);

export function playReport(players: Profile[] = getSave().players, now = new Date()): string {
  const lines = [`Brick Town play report – ${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`, ''];
  for (const p of players) {
    lines.push(`${p.name} (${p.animal}) – ${p.coins} coins`);
    const today = secondsPlayedOn(now, p);
    lines.push(`  Today: ${today ? mins(today) : 'not played yet'}`);
    const week = new Map<string, { s: number; n: number; c: number }>();
    const since = now.getTime() - 7 * 864e5;
    for (const e of p.log) {
      if (new Date(e.start).getTime() < since) continue;
      const w = week.get(e.game) ?? { s: 0, n: 0, c: 0 };
      w.s += e.seconds; w.n += 1; w.c += e.coins;
      week.set(e.game, w);
    }
    if (week.size === 0) lines.push('  Last 7 days: nothing played');
    else {
      lines.push('  Last 7 days:');
      for (const [g, w] of week) lines.push(`    ${gameName(g)}: ${w.n} ${w.n === 1 ? 'go' : 'goes'}, ${mins(w.s)}, ${w.c} coins`);
    }
    const recent = p.log.slice(-5).reverse();
    if (recent.length) {
      lines.push('  Most recent:');
      for (const e of recent) lines.push(`    ${new Date(e.start).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })} ${gameName(e.game)} (${mins(e.seconds)})`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

export function grownupsLock(parent: HTMLElement, onClose: () => void, onEditPlayer: (p: Profile) => void): void {
  grownupsGate(parent, () => grownups(parent, onClose, onEditPlayer), onClose);
}

function grownups(parent: HTMLElement, onClose: () => void, onEditPlayer: (p: Profile) => void): void {
  const save = getSave();
  const card = h('div', { class: 'card' });
  const panel = h('div', { class: 'panel grownups-area' }, card);
  const close = () => { panel.remove(); onClose(); };

  card.append(h('div', { style: 'display:flex;justify-content:space-between;align-items:center' },
    h('h2', {}, 'Grown-ups'),
    button({ icon: 'cross', aria: 'Close', colour: 'grey', round: true, onClick: close })));
  card.append(h('div', { class: 'row', style: 'justify-content:flex-start;margin:0 0 14px' },
    button({ icon: 'book', label: 'Homework and train tickets', colour: 'orange', onClick: () => { panel.remove(); familySettings(parent, onClose); } })));

  // Report
  const report = h('textarea', { class: 'report', readonly: true, 'aria-label': 'Play report' }) as HTMLTextAreaElement;
  report.value = playReport() + '\n' + fam().family.children.map((c) => homeworkReport(c)).join('\n\n');
  const copy = button({ label: 'Copy report', colour: 'blue', onClick: async () => {
    try { await navigator.clipboard.writeText(report.value); toast(panel, 'Copied', 'tick'); }
    catch { report.select(); document.execCommand('copy'); toast(panel, 'Copied', 'tick'); }
  } });
  card.append(h('div', { class: 'label' }, 'Play report'), report, h('div', { class: 'row', style: 'justify-content:flex-start;margin-top:10px' }, copy));

  // Settings
  const seg = (opts: [string, boolean, () => void][]) => {
    const wrap = h('div', { class: 'seg' });
    const render = () => {
      wrap.replaceChildren(...opts.map(([label, on, fn]) => button({ label, colour: on ? 'green' : 'white', onClick: () => { fn(); rerender(); } })));
    };
    render();
    return wrap;
  };
  const settings = h('div', {});
  const rerender = () => {
    settings.replaceChildren(
      h('div', { class: 'setting' }, 'Sound', seg([['On', !isMuted(), () => setMuted(false)], ['Off', isMuted(), () => setMuted(true)]])),
      h('div', { class: 'setting' }, 'Music', seg([['On', musicOn(), () => setMusicOn(true)], ['Off', !musicOn(), () => setMusicOn(false)]])),
      h('div', { class: 'setting' }, 'Daily play time (each player)', seg(LIMIT_CHOICES.map((m) => [m ? `${m} min` : 'No limit', (save.settings.dailyLimitMinutes || 0) === m, () => { save.settings.dailyLimitMinutes = m; commit(); renderPlayers(); }] as [string, boolean, () => void]))),
      h('div', { class: 'setting' }, 'Touch controls', seg([
        ['Thumb stick', save.settings.controls !== 'arrows', () => { save.settings.controls = 'stick'; commit(); }],
        ['Arrow pad', save.settings.controls === 'arrows', () => { save.settings.controls = 'arrows'; commit(); }],
      ])),
      h('div', { class: 'setting' }, 'Button size', seg([
        ['Small', save.settings.controlSize === 'small', () => { save.settings.controlSize = 'small'; commit(); }],
        ['Medium', (save.settings.controlSize ?? 'medium') === 'medium', () => { save.settings.controlSize = 'medium'; commit(); }],
        ['Large', save.settings.controlSize === 'large', () => { save.settings.controlSize = 'large'; commit(); }],
      ])),
      h('div', { class: 'setting' }, 'Thumb stick feel', seg([
        ['Gentle', save.settings.stickFeel === 'gentle', () => { save.settings.stickFeel = 'gentle'; commit(); }],
        ['Normal', (save.settings.stickFeel ?? 'normal') === 'normal', () => { save.settings.stickFeel = 'normal'; commit(); }],
        ['Quick', save.settings.stickFeel === 'quick', () => { save.settings.stickFeel = 'quick'; commit(); }],
      ])),
      h('div', { class: 'setting' }, 'Hands', seg([
        ['Stick left', !save.settings.lefty, () => { save.settings.lefty = false; commit(); }],
        ['Stick right', !!save.settings.lefty, () => { save.settings.lefty = true; commit(); }],
      ])),
      h('div', { class: 'setting' }, 'On-screen buttons', seg([
        ['On touch', (save.settings.touchShow ?? 'auto') === 'auto', () => { save.settings.touchShow = 'auto'; commit(); }],
        ['Always', save.settings.touchShow === 'always', () => { save.settings.touchShow = 'always'; commit(); }],
        ['Hide', save.settings.touchShow === 'off', () => { save.settings.touchShow = 'off'; commit(); }],
      ])),
      h('div', { class: 'setting' }, 'Battery saver (keeps tablets cool)', seg([
        ['On', batterySaver(), () => { save.settings.saver = true; commit(); }],
        ['Off', !batterySaver(), () => { save.settings.saver = false; commit(); }],
      ])),
      h('div', { class: 'setting' }, 'Play together (see the family on other tablets)', seg([
        ['On', save.settings.together !== false, () => { save.settings.together = true; commit(); }],
        ['Off', save.settings.together === false, () => { save.settings.together = false; commit(); }],
      ])),
      h('div', { class: 'setting' }, 'Graphics', seg([
        ['Fancy', save.settings.graphics === 'fancy', () => { save.settings.graphics = 'fancy'; commit(); }],
        ['Fast', save.settings.graphics === 'fast', () => { save.settings.graphics = 'fast'; commit(); }],
      ])),
    );
  };
  rerender();
  card.append(h('div', { class: 'label', style: 'margin-top:18px' }, 'Settings'), settings);

  // Players
  const list = h('div', {});
  const renderPlayers = () => {
    list.replaceChildren(...save.players.map((p) => h('div', { class: 'setting' },
      h('span', { style: 'display:flex;align-items:center;gap:10px' }, htmlEl(avatarIcon(p.animal, p.colour)), `${p.name} · ${p.coins} coins`),
      h('span', { class: 'seg' },
        save.settings.dailyLimitMinutes ? button({ label: `+15 min today (${Math.max(0, Math.ceil(secondsLeft(p) / 60))} left)`, colour: 'orange', onClick: () => { addExtra(p, 15); renderPlayers(); report.value = playReport(); } }) : null,
        h('span', { class: 'seg diff-seg', role: 'group', 'aria-label': `${p.name}'s difficulty` }, ...DIFFICULTY_ORDER.map((d) => {
          const on = difficultyOf(p) === d;
          const b = button({ label: DIFFICULTY_NAMES[d], colour: on ? 'green' : 'white', onClick: () => { p.difficulty = d; commit(); applyCalm(); renderPlayers(); } });
          b.setAttribute('aria-pressed', String(on));
          return b;
        })),
        h('span', { class: 'seg', role: 'group', 'aria-label': `${p.name}'s calm mode` }, ...([['Calm', true], ['Lively', false]] as const).map(([t, on]) => {
          const b = button({ label: t, colour: calmOf(p) === on ? 'green' : 'white', onClick: () => { setPlayerCalm(p, on); renderPlayers(); } });
          b.setAttribute('aria-pressed', String(calmOf(p) === on));
          return b;
        })),
        h('span', { class: 'seg', role: 'group', 'aria-label': `How ${p.name} jumps in Bolt's Big Rescue` }, ...([['Tap to jump', true], ['Jump button', false]] as const).map(([t, on]) => {
          const b = button({ label: t, colour: tapJumpOf(p) === on ? 'green' : 'white', onClick: () => { p.tapJump = on; commit(); renderPlayers(); } });
          b.setAttribute('aria-pressed', String(tapJumpOf(p) === on));
          return b;
        })),
        h('span', { class: 'seg link-seg', role: 'group', 'aria-label': `Whose train tickets ${p.name} uses` }, ...[{ key: '', displayName: 'Guest' }, ...fam().family.children].map((k) => {
          const on = (p.child ?? '') === k.key;
          const b = button({ label: k.displayName, colour: on ? 'blue' : 'white', onClick: () => {
            if (k.key) for (const other of save.players) if (other !== p && other.child === k.key) other.child = undefined;
            p.child = k.key || undefined; commit(); renderPlayers();
          } });
          b.setAttribute('aria-pressed', String(on));
          return b;
        })),
        button({ icon: 'paint', aria: `Change ${p.name}`, colour: 'blue', round: true, onClick: () => { panel.remove(); onEditPlayer(p); } }),
        button({ icon: 'bin', aria: `Remove ${p.name}`, colour: 'red', round: true, onClick: () => {
          if (confirm(`Remove ${p.name}? Their coins and scores will be deleted.`)) { removePlayer(p.id); renderPlayers(); report.value = playReport(); }
        } })))));
    list.querySelectorAll<HTMLElement>('.avatar-icon').forEach((s) => { s.style.width = '44px'; s.style.height = '44px'; });
  };
  renderPlayers();
  card.append(h('div', { class: 'label', style: 'margin-top:18px' }, 'Players'), list,
    h('p', { class: 'install-hint', style: 'text-align:left' }, 'Each player can belong to a child from Homework Hub (they then use that child\'s train tickets) or be a guest (no tickets needed). Difficulty, for each player. Easy: the helper is on (Pip shows the way, hearts never run out, baddies are slow). Normal: a fair challenge. Hard: quicker baddies and rivals, 2 hearts, and running out of hearts starts the level again. Expert: 1 heart, no checkpoints, less time. Calm: no camera shakes, a slower camera, fewer sparkles, and things fade in instead of bouncing. It starts on for Easy, and it is the same switch as Calm mode in Homework Hub. Tap to jump: in Bolt\'s Big Rescue, a tap anywhere on the right jumps, for little fingers that miss the button.'));

  const railway = clicketyRows(save.players);
  if (railway) card.append(h('div', { class: 'label', style: 'margin-top:18px' }, 'Clickety Junction: driving stage'), railway,
    h('p', { class: 'install-hint', style: 'text-align:left' }, 'Stage 1 is Go and Stop. Stage 2 adds a speed lever. Stage 3 is the full cab. After five good jobs the game says a child is ready, and you decide. They get a new cap next time they play, and Toot helps again for three jobs. Names typed for engines show here too.'));

  if (save.migratedFromV1) {
    card.append(h('p', { class: 'install-hint', style: 'text-align:left' }, `Players and coins were brought over from the old Brick Town on ${new Date(save.migratedFromV1).toLocaleDateString('en-GB')}. The old save is kept unchanged.`));
  }
  card.append(h('p', { class: 'install-hint', style: 'text-align:left' }, 'Everything stays on this device and your own home server. No accounts, ads, chat or links out. To install: Share → Add to Home Screen (iPad) or the install icon in the address bar.'));
  parent.append(panel);
}
