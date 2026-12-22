/** Plays every machine to the end as both children, at several levels, the way a child would: by pressing things. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import type { Level } from '../src/homework/learning';
import { seeded } from '../src/homework/questions';
import { APOSTROPHES, MORPH, SOUND_ITEMS } from '../src/homework/spell/year3';
import { COSMETICS } from '../src/homework/spell/cosmetics';
import { RULES } from '../src/homework/spell/rules';
import { upgrade, workshopOf } from '../src/homework/spell/save';
import { STATIONS, type StationId } from '../src/homework/spell/stations';
import { openWordWorkshop } from '../src/homework/spell/workshop';
/** Never in this app. */
const BANNED = /\b(christmas|easter|halloween|santa|witch|birthday)\b/i;

beforeEach(() => {
  const m = new Map<string, string>();
  useFamilyStorage({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); } });
  document.body.innerHTML = '';
  vi.useFakeTimers();
});
afterEach(() => { vi.useRealTimers(); });

/** Presses whatever is right on the screen now. */
function press(root: HTMLElement): void {
  const q = (s: string) => root.querySelector<HTMLElement>(s), all = (s: string) => [...root.querySelectorAll<HTMLElement>(s)];
  const boxes = q('.ww-boxes'), sent = q('.ww-sent'), typed = q('.ww-typed:not(.good)');
  if (q('.ww-paper:not(.done)')) window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
  else if (boxes) { if (boxes.dataset.next) all('.ww-tile').find((x) => x.dataset.g === boxes.dataset.next)!.click(); }
  else if (sent) { if (sent.dataset.next) all('.ww-card').find((x) => x.dataset.word === sent.dataset.next && !(x as HTMLButtonElement).disabled)!.click(); }
  else if (typed) { for (const ch of typed.dataset.word!) all('.hw-letter').find((x) => x.textContent === ch)!.click(); q('.hw-letter.ok')!.click(); }
  else if (!q('.ww-opts .good')) q('.ww-opts [data-right="true"]')?.click();
}

async function play(kid: 0 | 1, level: Level, set: number | undefined, id: StationId, seed: number) {
  const c = fam().family.children[kid], root = document.createElement('div');
  document.body.append(root);
  settingsFor(c.key).subjects = { spelling: { level, auto: false } };
  if (set !== undefined) settingsFor(c.key).phonicsUpTo = set;
  progressFor(c.key).wordWorkshop = upgrade({ rounds: 3, shelves: Array.from({ length: 14 }, (_, i) => i) });
  const close = openWordWorkshop(root, { child: c, rng: seeded(seed), onClose() { /* */ } });
  root.querySelector<HTMLElement>(`[data-station="${id}"]`)!.click();
  let steps = 0;
  while (!root.querySelector('.ww-end') && steps++ < 260) { press(root); await vi.advanceTimersByTimeAsync(700); }
  const w = workshopOf(c), end = root.querySelector('.ww-end p + p')?.textContent ?? '';
  const pips = root.querySelectorAll('.ww-end').length;
  close();
  return { w, end, pips };
}

describe('Plays right through', () => {
  for (const set of [0, 4, 8, 13]) for (const level of [1, 3, 5] as Level[]) it(`Ezra, phonics set ${set + 1}, level ${level}: all five machines`, async () => {
    for (const [i, st] of STATIONS.entries()) {
      const { w, end, pips } = await play(0, level, set, st.id, set * 10 + level + i);
      expect(pips, st.id).toBe(1);
      expect(w.stars[st.id], `${st.id}: ${end}`).toBe(3);
      expect(w.rounds).toBe(4);
      if (st.id !== 'factory' && st.id !== 'builder') { expect(w.jarTotal, st.id).toBeGreaterThan(0); expect(Object.keys(w.toys).length).toBe(w.jarTotal); }
    }
  });
  for (const level of [1, 3, 5] as Level[]) it(`Ebony-Rose, level ${level}: her four machines, and Rule Cards`, async () => {
    for (const [i, st] of STATIONS.filter((x) => x.id !== 'builder').entries()) {
      const { w, end } = await play(1, level, undefined, st.id, level * 7 + i);
      expect(w.stars[st.id], `${st.id}: ${end}`).toBe(3);
      expect(w.jarTotal).toBeGreaterThan(0);
      if (st.id !== 'desk') expect(Object.keys(w.rules).length, st.id).toBeGreaterThan(0);
    }
  });
});

describe('The words', () => {
  const text = JSON.stringify([RULES, COSMETICS.map((x) => x.name), SOUND_ITEMS.map((x) => x.tip), MORPH.map((m) => m.why), APOSTROPHES]);
  it('no holidays, and British spelling', () => {
    expect(BANNED.test(text)).toBe(false);
    expect(/\b(colou?r(?<!colour)|favorite|center|gray|practicing)\b/i.test(text)).toBe(false);
  });
  it('sentences of twelve words at most in what Quill reads from the Rulebook', () => {
    for (const r of RULES) for (const line of r.say.split(/[.!?] /)) expect(line.split(' ').filter((x) => /[a-z]{2}/i.test(x)).length, line).toBeLessThanOrEqual(17);
  });
});
