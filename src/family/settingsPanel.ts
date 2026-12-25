/**
 * Grown-ups: Homework Hub and train tickets, per child. What earns a ticket,
 * which times tables, this week's spellings, ticket length and rule, grant a
 * ticket now, the homework report, the PIN and the home server's status.
 */
import { PICKER_TABLES, ROCKET, YEAR3, TABLE_SKILLS, skillById } from '../homework/questions';
import { listsPanel } from './listsPanel';
import { discoveryPanel } from './discoveryPanel';
import { learningPanel, rocketLine, questLine, workshopLine } from './learningPanel';
import { voicePanel } from './voicePanel';
import { ACTIVITIES, allTables, shownTables } from '../homework/activities';
import { LEVEL_NAMES, LIVE_SUBJECTS, SUBJECTS, levelFor, signal } from '../homework/learning';
import { listsFor } from './wordLists';
import { currentStage } from '../homework/adaptive';
import { avatarIcon } from '../ui/avatarIcon';
import { button, h, htmlEl, iconEl, toast } from '../ui/dom';
import {
  dayKey, fam, goalProgress, grantTicket, progressFor, setPin, settingsFor, ticketSeconds, touchFamily,
  type Child, type GoalKind, type HomeworkSettings, type TicketRule,
} from './family';
import { askPin } from './gate';
import { serverState, syncNow } from './sync';

const GOAL_NAMES: Record<GoalKind, string> = { correct: 'Right answers', minutes: 'Minutes', rounds: 'Rounds' };
const GOAL_CHOICES: Record<GoalKind, number[]> = { correct: [10, 15, 20, 25, 30, 40, 50], minutes: [5, 10, 15, 20, 30], rounds: [1, 2, 3, 4, 5, 6] };
const RULE_NAMES: Record<TicketRule, string> = { on: 'On', gentle: 'Gentle', off: 'Off' };
const STAGE_LABELS = ['', '1 Launch Pad', '2 Lift-off', '3 Orbit', '4 Moon', '5 Mars', '6 Jupiter', '7 Saturn', '8 Deep Space'];

type Opt = [string, boolean, () => void];

/** Plain-text homework report for one child (also used by the Brick Town report). */
export function homeworkReport(c: Child, now = new Date()): string {
  const p = progressFor(c.key);
  const lines = [`${c.displayName} – Homework Hub`];
  const g = goalProgress(c.key, now);
  lines.push(`  Today: ${g.done} ${GOAL_NAMES[g.kind].toLowerCase()} (goal ${g.target})${p.days[dayKey(now)]?.ticket ? ' – ticket earned' : ''}`);
  const week: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now); d.setDate(d.getDate() - i);
    const s = p.days[dayKey(d)];
    if (s && (s.correct || s.wrong)) week.push(`    ${d.toLocaleDateString('en-GB', { weekday: 'short' })}: ${s.correct} right, ${s.wrong} to practise, ${Math.round(s.seconds / 60)} min${s.ticket ? ', ticket' : ''}`);
  }
  lines.push(week.length ? '  Last 7 days:' : '  Last 7 days: no homework yet', ...week);
  const skills = c.track === 'rocket' ? ROCKET : YEAR3;
  const done = [...skills, ...TABLE_SKILLS].filter((s) => p.skills[s.id]?.mastered).map((s) => s.label);
  if (c.track === 'rocket') lines.push(`  Number Rocket stage: ${STAGE_LABELS[currentStage(p, ROCKET, settingsFor(c.key).maxStage)]}`);
  lines.push(`  Mastered: ${done.length ? done.join(', ') : 'nothing yet'}`);
  const learning = Object.entries(p.skills).filter(([, s]) => !s.mastered && s.seen >= 3).map(([id, s]) => `${skillById(id)?.label ?? id} (${Math.round((s.recent.filter(Boolean).length / Math.max(1, s.recent.length)) * 100)}%)`);
  if (learning.length) lines.push(`  Learning now: ${learning.join(', ')}`);
  const s = settingsFor(c.key);
  const lv = SUBJECTS.filter((x) => LIVE_SUBJECTS.includes(x.id)).map((x) => `${x.name.replace(/ \(.*\)/, '')} ${LEVEL_NAMES[levelFor(p, s, x.id)]}${s.subjects?.[x.id]?.auto === false ? ' (set)' : ''}, ${signal(p.levels?.[x.id])}`);
  lines.push(`  Levels: ${lv.join('; ')}`);
  lines.push(`  ${rocketLine(c)}`);
  lines.push(`  ${workshopLine(c)}`);
  lines.push(`  ${questLine(c)}`);
  if (p.tricky.length) lines.push(`  Tricky lately: ${[...new Set(p.tricky.slice(-8).map((t) => t.q))].join('; ')}`);
  for (const l of listsFor(c.key).filter((x) => x.active)) {
    lines.push(`  ${l.kind === 'tricky' ? 'Tricky words' : 'Spellings'} – ${l.name}: ${l.words.map((w) => { const st = p.words[w.toLowerCase()]; return `${w} ${st ? `${st.right}/${st.right + st.wrong}${st.known ? ' known' : st.pile ? ' (tricky)' : ''}` : '–'}`; }).join(', ')}`);
  }
  const ttDone = TABLE_SKILLS.filter((t) => p.bests[`speed:${t.id.slice(3)}`]).map((t) => `${t.id.slice(3)}×: ${p.bests[`speed:${t.id.slice(3)}`]}`);
  if (ttDone.length) lines.push(`  Times tables speed runs: ${ttDone.join(', ')}`);
  if (p.bests.speed) lines.push(`  Speed Run best: ${p.bests.speed} in a minute`);
  return lines.join('\n');
}

export function familySettings(parent: HTMLElement, onClose: () => void, startChild?: string): void {
  const card = h('div', { class: 'card family-settings' });
  const panel = h('div', { class: 'panel grownups-area' }, card);
  parent.append(panel);
  const close = () => { panel.remove(); onClose(); };
  let current = fam().family.children.find((c) => c.key === startChild) ?? fam().family.children[0];

  const seg = (opts: Opt[], label?: string) => {
    const wrap = h('div', { class: 'seg', role: 'group', 'aria-label': label });
    for (const [text, on, fn] of opts) {
      const b = button({ label: text, colour: on ? 'green' : 'white', onClick: () => { fn(); render(); } });
      b.setAttribute('aria-pressed', String(on));
      wrap.append(b);
    }
    return wrap;
  };
  const save = (fn: (s: HomeworkSettings) => void) => () => { fn(settingsFor(current.key)); touchFamily(); };

  function render() {
    const c = current;
    const s = settingsFor(c.key);
    const tabs = h('div', { class: 'seg family-tabs', role: 'tablist' }, ...fam().family.children.map((k) => {
      const b = h('button', { class: `btn ${k.key === c.key ? 'blue' : 'white'}`, type: 'button', role: 'tab', 'aria-selected': String(k.key === c.key) }, htmlEl(avatarIcon(k.animal, k.colour)), k.displayName);
      b.addEventListener('click', () => { current = k; render(); });
      return b;
    }));

    const g = goalProgress(c.key);
    const left = Math.ceil(ticketSeconds(c.key) / 60);
    const status = h('p', { class: 'install-hint', style: 'text-align:left;margin:6px 0 0' },
      `Today: ${Math.min(g.done, g.target)} of ${g.target} ${GOAL_NAMES[g.kind].toLowerCase()}${g.done >= g.target ? ' (goal done)' : ''}. Tickets: ${left ? `${left} min of Brick Town left` : 'none waiting'}.`);

    const name = h('input', { class: 'text-input', value: c.displayName, maxlength: '20', 'aria-label': 'Name' }) as HTMLInputElement;
    name.addEventListener('change', () => { c.displayName = name.value.trim().slice(0, 20) || c.displayName; touchFamily(); render(); });
    const year = seg(['R', '1', '2', '3', '4', '5', '6'].map((y) => [y === 'R' ? 'Reception' : `Year ${y}`, c.yearGroup === y, () => { c.yearGroup = y; touchFamily(); }] as Opt), 'School year');

    // The Light-up Wall: which tables show, which have a gold edge (doing them at school), and how far each goes
    const tableSeg = (label: string, isOn: (t: number) => boolean, flip: (t: number) => void) => h('div', { class: 'seg tables-pick', role: 'group', 'aria-label': label }, ...PICKER_TABLES.map((t) => {
      const on = isOn(t);
      const b = button({ label: `${t}×`, colour: on ? 'green' : 'white', onClick: () => { flip(t); touchFamily(); render(); } });
      b.setAttribute('aria-pressed', String(on));
      return b;
    }));
    const shown = s.showTables;
    const showSeg = tableSeg('Tables on the Light-up Wall', (t) => !shown || shown.includes(t), (t) => {
      const now = shown ?? [...PICKER_TABLES];
      const next = now.includes(t) ? now.filter((x) => x !== t) : [...now, t].sort((a, b2) => a - b2);
      if (next.length) s.showTables = next.length === PICKER_TABLES.length ? null : next;
    });
    const schoolSeg = tableSeg('Doing at school', (t) => s.schoolTables.includes(t), (t) => {
      s.schoolTables = s.schoolTables.includes(t) ? s.schoolTables.filter((x) => x !== t) : [...s.schoolTables, t].sort((a, b2) => a - b2);
    });

    // The classroom's own tables: every one is there unless it is unticked, and one always stays
    const seen = shownTables(c), every = allTables(c);
    const roomTables = h('div', { class: 'seg room-tables', role: 'group', 'aria-label': 'Tables in the classroom' }, ...every.map((id) => {
      const on = seen.includes(id);
      const b = h('button', { class: `btn ${on ? 'green' : 'white'}`, type: 'button', 'aria-pressed': String(on), 'data-table': id }, htmlEl(ACTIVITIES[id].icon), ACTIVITIES[id].name, iconEl(on ? 'tick' : 'cross'));
      b.addEventListener('click', () => {
        const next = every.filter((x) => (x === id ? !on : seen.includes(x)));
        if (!next.length) { toast(panel, 'One table always stays', 'tick'); return; }
        s.roomTables = next.length === every.length ? null : next;
        touchFamily(); render();
      });
      return b;
    }));

    // Fetched when it's needed: it brings the three maths worlds with it
    const goals = h('div');
    void import('./goalsPanel').then((m) => goals.append(m.goalsPanel(c))).catch(() => {});

    const report = h('textarea', { class: 'report', readonly: true, 'aria-label': 'Homework report' }) as HTMLTextAreaElement;
    report.value = homeworkReport(c);

    const server = serverState();
    const serverLine = h('p', { class: 'install-hint', style: 'text-align:left' },
      server === 'online' ? `Home server: connected. Tickets, homework and Brick Town players are shared between the tablets${fam().lastSync ? ` (last synced ${new Date(fam().lastSync!).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })})` : ''}.`
        : server === 'offline' ? 'Home server: not reachable just now. Everything is saved on this tablet and is shared when the server is back.'
          : 'Home server: checking…');

    card.replaceChildren(...[
      h('div', { style: 'display:flex;justify-content:space-between;align-items:center' }, h('h2', {}, 'Homework and tickets'), button({ icon: 'cross', aria: 'Close', colour: 'grey', round: true, onClick: close })),
      tabs, status,
      h('div', { class: 'label', style: 'margin-top:16px' }, 'Child'),
      h('div', { class: 'setting' }, 'Name', name),
      h('div', { class: 'setting' }, 'School year', year),
      h('div', { class: 'label', style: 'margin-top:16px' }, 'What earns a train ticket'),
      h('div', { class: 'setting' }, 'Count', seg((Object.keys(GOAL_NAMES) as GoalKind[]).map((k) => [GOAL_NAMES[k], s.goal.kind === k, save((x) => { x.goal = { kind: k, target: GOAL_CHOICES[k].includes(x.goal.target) && x.goal.kind === k ? x.goal.target : GOAL_CHOICES[k][2] }; })] as Opt), 'What counts')),
      h('div', { class: 'setting' }, 'How many today', seg(GOAL_CHOICES[s.goal.kind].map((n) => [String(n), s.goal.target === n, save((x) => { x.goal.target = n; })] as Opt), 'How many')),
      h('div', { class: 'label', style: 'margin-top:16px' }, 'Tables in the classroom'),
      roomTables,
      h('div', { class: 'label', style: 'margin-top:16px' }, 'Times Tables (multiplication only)'),
      h('div', { class: 'setting' }, 'Show on the Light-up Wall', h('span', { class: 'seg' }, button({ label: 'All ten', colour: !shown ? 'green' : 'white', onClick: () => { s.showTables = null; touchFamily(); render(); } }), showSeg)),
      h('div', { class: 'setting' }, 'Doing at school (a gold edge)', schoolSeg),
      h('div', { class: 'setting' }, 'Each table goes up to', seg([['× 10', !s.upTo12, save((x) => { x.upTo12 = false; })], ['× 12', s.upTo12, save((x) => { x.upTo12 = true; })]], 'Up to')),
      c.track === 'rocket' ? h('div', { class: 'setting' }, 'Number Rocket can go up to', seg([4, 5, 6, 7, 8].map((n) => [STAGE_LABELS[n], s.maxStage === n, save((x) => { x.maxStage = n; })] as Opt), 'Highest stage')) : null,
      learningPanel(c, render),
      goals,
      listsPanel(c, render),
      discoveryPanel(c, render),
      h('div', { class: 'label', style: 'margin-top:16px' }, 'Train tickets'),
      h('div', { class: 'setting' }, 'Ticket rule', seg((['on', 'gentle', 'off'] as TicketRule[]).map((r) => [RULE_NAMES[r], s.rule === r, save((x) => { x.rule = r; })] as Opt), 'Ticket rule')),
      h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, 'On: Brick Town games need a ticket (the village, shop and Town Hall are always open). Gentle: games are always open, and a ticket adds a gold carriage and double coins. Off: no tickets.'),
      h('div', { class: 'setting' }, 'Ticket length', seg([15, 20, 30, 45, 60].map((m) => [`${m} min`, s.ticketMinutes === m, save((x) => { x.ticketMinutes = m; })] as Opt), 'Ticket length')),
      h('div', { class: 'setting' }, 'Bonus ticket for doing the goal twice (once a day)', seg([['On', s.bonus, save((x) => { x.bonus = true; })], ['Off', !s.bonus, save((x) => { x.bonus = false; })]])),
      h('div', { class: 'setting' }, 'A finished sticker page brings coins in Brick Town', seg([['On', s.learningCoins !== false, save((x) => { x.learningCoins = true; })], ['Off', s.learningCoins === false, save((x) => { x.learningCoins = false; })]], 'Coins for sticker pages')),
      h('div', { class: 'setting' }, 'Weekends', seg([['Same as weekdays', !s.weekendFree, save((x) => { x.weekendFree = false; })], ['Free play', s.weekendFree, save((x) => { x.weekendFree = true; })]])),
      h('div', { class: 'setting' }, 'Grant a ticket now', h('span', { class: 'seg' }, ...[15, 30, 60].map((m) => button({ label: `${m} min`, colour: 'orange', onClick: () => { grantTicket(c.key, m); toast(panel, `${c.displayName} has a ${m}-minute ticket`, 'tick'); render(); } })))),
      h('div', { class: 'label', style: 'margin-top:16px' }, 'Homework report'),
      report,
      h('div', { class: 'row', style: 'justify-content:flex-start;margin-top:8px' }, button({ label: 'Copy report', colour: 'blue', onClick: async () => {
        const all = fam().family.children.map((k) => homeworkReport(k)).join('\n\n');
        try { await navigator.clipboard.writeText(all); toast(panel, 'Copied', 'tick'); } catch { report.select(); document.execCommand('copy'); }
      } })),
      voicePanel(render),
      h('div', { class: 'label', style: 'margin-top:16px' }, 'Grown-ups PIN'),
      h('div', { class: 'setting' }, fam().family.pin ? 'A PIN is set' : 'No PIN yet (only the hold button)', h('span', { class: 'seg' },
        button({ label: fam().family.pin ? 'Change PIN' : 'Set a PIN', colour: 'blue', onClick: () => askPin(card, (pin) => { setPin(pin); toast(panel, 'PIN saved', 'tick'); render(); }, render, 'Choose a 4-digit PIN', false) }),
        fam().family.pin ? button({ label: 'Remove PIN', colour: 'white', onClick: () => { setPin(null); render(); } }) : null)),
      serverLine,
      h('p', { class: 'install-hint', style: 'text-align:left' }, 'Names, answers, word lists and recordings stay on the tablets and your home server. Nothing is sent anywhere else.'),
    ].filter((x) => x !== null) as HTMLElement[]);
    card.querySelectorAll<HTMLElement>('.family-tabs .avatar-icon').forEach((a) => { a.style.width = '36px'; a.style.height = '36px'; });
  }
  render();
  void syncNow().then(() => { if (panel.isConnected && !['TEXTAREA', 'INPUT'].includes(document.activeElement?.tagName ?? '')) render(); });
}
