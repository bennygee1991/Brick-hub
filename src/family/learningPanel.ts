/**
 * Grown-ups: learning levels and access needs, per child. Each subject has its
 * own level (Explore to Extend) and an Automatic switch; a plain-words signal
 * of how it is going; when the level changed; and the skills covered, with
 * where they sit in the curriculum. Access needs (big text, read aloud, calm)
 * are separate: they change how the Hub looks and sounds, never how hard it is.
 */
import { CURRICULUM, YEAR_NAMES, type Year } from '../homework/curriculum';
import { LEVEL_NAMES, levelAbout, LIVE_SUBJECTS, SUBJECTS, levelFor, setAuto, setLevel, signal, subjectState, type Level } from '../homework/learning';
import { ROCKET, TABLE_SKILLS, YEAR3, type Skill } from '../homework/questions';
import { PLANETS, trackOf } from '../homework/rocket/planets';
import { MACHINES } from '../homework/workshop/machines';
import { REGIONS } from '../homework/quest/regions';
import { QUEST_3, QUEST_R } from '../homework/quest/skills';
import { WORKSHOP_3, WORKSHOP_R } from '../homework/workshop/skills';
import { button, h } from '../ui/dom';
import { setChildCalm } from './calmLink';
import { progressFor, settingsFor, touchFamily, touchProgress, type Child } from './family';
import { phonicsPanel } from './phonicsPanel';

const LEVELS: Level[] = [1, 2, 3, 4, 5];

/** Number Rocket in a sentence: parts mended and where next. */
export function rocketLine(c: Child): string {
  const track = trackOf(c.yearGroup);
  const r = progressFor(c.key).rocket ?? {};
  const done = PLANETS.filter((p) => r[`${track}:${p.id}`]?.part);
  const next = PLANETS.find((p) => !r[`${track}:${p.id}`]?.part);
  return `Number Rocket (${track === 'R' ? 'Reception' : 'Year 3'} planets): ${done.length} of ${PLANETS.length} rocket parts mended${done.length ? ` (${done.map((p) => p.name).join(', ')})` : ''}.${next ? ` Next: ${next.name}, ${next[track].about.toLowerCase()}.` : ' Every planet done.'}`;
}
export function workshopLine(c: Child): string {
  const track = trackOf(c.yearGroup);
  const r = progressFor(c.key).workshop ?? {};
  const done = MACHINES.filter((m) => r[`${track}:${m.id}`]?.part);
  const next = MACHINES.find((m) => !r[`${track}:${m.id}`]?.part);
  const log = progressFor(c.key).factLog ?? {};
  const facts = Object.keys(log).length;
  return `Times Tables workshop (${track === 'R' ? 'Reception' : 'Year 3'} machines): ${done.length} of ${MACHINES.length} robot parts built${done.length ? ` (${done.map((m) => m.name).join(', ')})` : ''}.${next ? ` Next: ${next.name}, ${next[track].about.toLowerCase()}.` : ' Every machine done.'}${facts ? ` ${facts} different times-table facts answered so far.` : ''}`;
}
export function questLine(c: Child): string {
  const track = trackOf(c.yearGroup);
  const r = progressFor(c.key).quest ?? {};
  const mine = REGIONS.filter((rg) => rg[track]);
  const done = mine.filter((rg) => r[`${track}:${rg.id}`]?.part);
  const next = mine.find((rg) => !r[`${track}:${rg.id}`]?.part);
  return `Maths Quest for ${c.displayName} (${track === 'R' ? 'Reception map' : 'Year 3 map'}): ${done.length} of ${mine.length} regions explored${done.length ? ` (${done.map((rg) => rg.name).join(', ')})` : ''}.${next ? ` Next: ${next.name}, ${next[track]!.about.toLowerCase()}.` : ' The treasure map is complete.'}`;
}
const YEARS: Year[] = ['EYFS', 'Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6'];

const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** The skills behind each live subject, for this child. */
function skillsFor(c: Child, id: string): Skill[] {
  if (id === 'number') return c.track === 'rocket' ? [...ROCKET, ...QUEST_R] : [...YEAR3, ...QUEST_3];
  if (id === 'tables') return [...(c.track === 'rocket' ? WORKSHOP_R : WORKSHOP_3), ...TABLE_SKILLS];
  return [];
}

export function learningPanel(c: Child, rerender: () => void): HTMLElement {
  const s = settingsFor(c.key);
  const p = progressFor(c.key);
  const young = c.yearGroup === 'R' || c.yearGroup === '1';
  const changed = () => { touchFamily(); touchProgress(c.key); rerender(); };

  const rows = SUBJECTS.filter((x) => LIVE_SUBJECTS.includes(x.id)).map((sub) => {
    const auto = s.subjects?.[sub.id]?.auto !== false;
    const level = levelFor(p, s, sub.id);
    const st = p.levels?.[sub.id];
    const chips = h('div', { class: 'seg', role: 'group', 'aria-label': `${sub.name} level` }, ...LEVELS.map((l) => {
      const b = button({ label: LEVEL_NAMES[l], colour: l === level ? 'green' : 'white', onClick: () => { setLevel(p, s, sub.id, l); changed(); } });
      b.setAttribute('aria-pressed', String(l === level));
      b.title = levelAbout(l, young);
      return b;
    }));
    const autoSeg = h('div', { class: 'seg', role: 'group', 'aria-label': `${sub.name} automatic` },
      ...([['Automatic', true], ['Stay here', false]] as const).map(([label, on]) => {
        const b = button({ label, colour: auto === on ? 'green' : 'white', onClick: () => { setAuto(s, sub.id, on, p); subjectState(p, s, sub.id); changed(); } });
        b.setAttribute('aria-pressed', String(auto === on));
        return b;
      }));
    const last = st?.history?.at(-1);
    const how = signal(st);
    const note = `${levelAbout(level, young)}. Lately: ${how}${st?.recent.length ? ` (${st.recent.filter(Boolean).length} of ${st.recent.length} right first time)` : ''}.${last ? ` Level last changed ${fmtDay(last.day)}.` : ''}`;

    // Skills covered, grouped by curriculum year
    const skills = skillsFor(c, sub.id);
    const byYear = new Map<Year, string[]>();
    for (const sk of skills) {
      const tag = CURRICULUM[sk.id];
      if (!tag) continue;
      const ss = p.skills[sk.id];
      const state = ss?.mastered ? 'secure' : ss && ss.seen >= 3 ? 'practising' : ss?.seen ? 'started' : '';
      const list = byYear.get(tag.year) ?? [];
      list.push(`${sk.label}${state ? ` – ${state}` : ''} (${tag.area}: ${tag.statement})`);
      byYear.set(tag.year, list);
    }
    const covered = skills.length ? h('details', { class: 'disc-admin-facts' }, h('summary', {}, 'Skills and curriculum links'),
      ...YEARS.filter((y) => byYear.has(y)).map((y) => h('div', {}, h('b', {}, `Based on ${YEAR_NAMES[y]}`), h('ul', {}, ...byYear.get(y)!.map((t) => h('li', {}, t))))),
      h('p', { class: 'src' }, 'Links are paraphrased from the EYFS Early Learning Goals and the National Curriculum for England. They show what a skill is for, not a grade.'),
      st?.history?.length ? h('p', {}, h('b', {}, 'Level over time: '), st.history.map((x) => `${fmtDay(x.day)} ${LEVEL_NAMES[x.level]}`).join(' → ')) : null,
    ) : null;

    return h('div', { class: 'learn-row' },
      h('div', { class: 'setting' }, h('b', {}, sub.name), chips),
      h('div', { class: 'setting' }, 'Adjusts itself', autoSeg),
      h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 6px' }, note),
      covered);
  });

  const acc = s.access ?? {};
  const flag = (key: 'bigText' | 'readAloud' | 'calm' | 'scenes' | 'bigButtons', label: string, normally = false) => h('div', { class: 'setting' }, label, h('div', { class: 'seg', role: 'group', 'aria-label': label },
    ...([['On', true], ['Off', false]] as const).map(([t, on]) => {
      const b = button({ label: t, colour: (acc[key] ?? normally) === on ? 'green' : 'white', onClick: () => { if (key === 'calm') setChildCalm(c.key, on); else settingsFor(c.key).access = { ...(settingsFor(c.key).access ?? {}), [key]: on }; touchFamily(); rerender(); } });
      b.setAttribute('aria-pressed', String((acc[key] ?? normally) === on));
      return b;
    })));

  return h('div', {},
    h('div', { class: 'label', style: 'margin-top:16px' }, 'Learning levels'),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, `Each subject has its own level for ${c.displayName}. Automatic moves one step at a time, at most once a day, after enough answers, and nothing is said to ${c.displayName} about it. Choose "Stay here" to keep the level you pick. For Spellings (the Word Workshop) and Tricky Words (the Word Detectives) the level sets how many cards there are to choose from, how soon a hint glows, and how long a round is. French and Discovery join as each area is rebuilt.`),
    ...rows,
    h('div', { class: 'setting' }, 'Number Rocket planets', h('div', { class: 'seg', role: 'group', 'aria-label': 'Number Rocket planets' },
      ...([['One after another', false], ['All open', true]] as const).map(([t, on]) => {
        const b = button({ label: t, colour: !!s.rocketOpen === on ? 'green' : 'white', onClick: () => { settingsFor(c.key).rocketOpen = on; touchFamily(); rerender(); } });
        b.setAttribute('aria-pressed', String(!!s.rocketOpen === on));
        return b;
      }))),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, rocketLine(c)),
    h('div', { class: 'setting' }, 'Times Tables machines', h('div', { class: 'seg', role: 'group', 'aria-label': 'Times Tables machines' },
      ...([['One after another', false], ['All open', true]] as const).map(([t, on]) => {
        const b = button({ label: t, colour: !!s.workshopOpen === on ? 'green' : 'white', onClick: () => { settingsFor(c.key).workshopOpen = on; touchFamily(); rerender(); } });
        b.setAttribute('aria-pressed', String(!!s.workshopOpen === on));
        return b;
      }))),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, workshopLine(c)),
    h('div', { class: 'setting' }, 'Maths Quest regions', h('div', { class: 'seg', role: 'group', 'aria-label': 'Maths Quest regions' },
      ...([['One after another', false], ['All open', true]] as const).map(([t, on]) => {
        const b = button({ label: t, colour: !!s.questOpen === on ? 'green' : 'white', onClick: () => { settingsFor(c.key).questOpen = on; touchFamily(); rerender(); } });
        b.setAttribute('aria-pressed', String(!!s.questOpen === on));
        return b;
      }))),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, questLine(c)),
    young ? phonicsPanel(c, rerender) : null,
    h('div', { class: 'label', style: 'margin-top:16px' }, 'Access'),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, 'These change how the Hub looks and sounds, never how hard the work is.'),
    flag('bigText', 'Bigger text and buttons'),
    flag('readAloud', 'Read every question aloud'),
    flag('calm', 'Calm mode (less movement, here and in Brick Town)'),
    flag('scenes', 'Moving scenes and toy games around the questions', true),
    flag('bigButtons', 'Learning Arcade with plain big buttons instead of toy games'),
  );
}
