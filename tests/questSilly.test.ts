// @vitest-environment jsdom
/** Fidget's silly moments in a Maths Quest round: when they come, when they must not, and that the round waits for them. */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calmFrom } from '../src/core/calm';
import * as speech from '../src/core/speak';
import * as sprites from '../src/core/sprites';
import { fam, useFamilyStorage } from '../src/family/family';
import { PAWN_MOMENTS } from '../src/homework/quest/pawnComesAlive';
import { openRound } from '../src/homework/round';
import { board } from '../src/homework/skins/board';
import { forgetSilly } from '../src/homework/workshop/silly';

const sheet = (g: string, area = 'homework') => JSON.parse(readFileSync(`public/assets/sprites/${area}/${g}.json`, 'utf8'));
let chance = 0;
beforeEach(() => {
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
  document.body.replaceChildren();
  chance = 0;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance', 'Date'] });
  vi.spyOn(Math, 'random').mockImplementation(() => chance);
  vi.spyOn(sprites, 'loadAtlas').mockImplementation(async (a, s) => sheet(s, a));
  vi.spyOn(sprites, 'drawSprite').mockReturnValue(true);
  vi.spyOn(speech, 'isSpeaking').mockReturnValue(false);
  calmFrom(() => false); forgetSilly();
});
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); calmFrom(() => false); });

const start = async (o: { total?: number; calm?: boolean; story?: boolean } = {}) => {
  const strip = document.createElement('div'), b = board();
  document.body.append(strip);
  b.mount(strip, { young: true, total: 5, calm: false, place: 'meadow', ...o });
  await vi.advanceTimersByTimeAsync(10);
  return { b, fox: () => strip.querySelector('.bd-fidget'), pawn: strip.querySelector<SVGElement>('.pawn')! };
};

describe('Fidget being silly in a round', () => {
  it('has a picture for each moment, and each is about two seconds', () => {
    const { anims } = sheet('quest_fidget_more');
    for (const m of PAWN_MOMENTS) {
      const a = anims[`fidget_${m.act}`];
      expect((a.frames.length / a.fps) * 1000, m.act).toBeLessThanOrEqual(m.ms);
      expect(m.ms).toBeLessThanOrEqual(2500);
    }
  });
  it('comes once, after a right answer, and the pawn is back afterwards', async () => {
    const { b, fox, pawn } = await start();
    expect(b.right(0, true, 1)).toBeFalsy();
    const wait = b.right(1, true, 2) as number;
    expect(wait).toBeGreaterThan(2000);
    expect(fox()).toBeNull();
    await vi.advanceTimersByTimeAsync(600);
    expect(fox()).toBeTruthy(); expect(pawn.style.opacity).toBe('0');
    await vi.advanceTimersByTimeAsync(wait - 600);
    expect(fox()).toBeNull(); expect(pawn.style.opacity).toBe('');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(b.right(2, true, 3)).toBeFalsy();
  });
  it('gives way at once when the next question, or the end, comes early', async () => {
    const { b, fox, pawn } = await start();
    b.right(0, true, 1); b.right(1, true, 2);
    await vi.advanceTimersByTimeAsync(600);
    b.question(2);
    expect(fox()).toBeNull(); expect(pawn.style.opacity).toBe('');
    const two = await start();
    await vi.advanceTimersByTimeAsync(20_000);
    two.b.right(0, true, 1); two.b.right(1, true, 2);
    two.b.dispose();
    await vi.advanceTimersByTimeAsync(3000);
    expect(document.querySelector('.bd-fidget')).toBeNull();
  });
  it('is never in calm mode, in a story, over the voice, on the last answer or without its pictures', async () => {
    const quiet = async (o: Parameters<typeof start>[0], n = 1) => { const { b } = await start(o); let any = 0; for (let i = 0; i <= n; i++) any += (b.right(i, true, 1) as number) || 0; return any; };
    expect(await quiet({ calm: true })).toBe(0);
    expect(await quiet({ story: true })).toBe(0);
    expect(await quiet({ total: 2 })).toBe(0);
    vi.mocked(speech.isSpeaking).mockReturnValue(true);
    expect(await quiet({})).toBe(0);
    vi.mocked(speech.isSpeaking).mockReturnValue(false);
    vi.mocked(sprites.loadAtlas).mockResolvedValue(null);
    expect(await quiet({})).toBe(0);
  });
  it('comes in about one round in five', async () => {
    let rounds = 0;
    for (let i = 0; i < 100; i++) { chance = i / 100; forgetSilly(); const { b } = await start(); b.right(0, true, 1); if (b.right(1, true, 1)) rounds++; b.dispose(); }
    expect(rounds).toBe(20);
  });
});

describe('the round waits for him', () => {
  const play = async () => {
    const child = fam().family.children.find((c) => c.key === 'ezra')!, seen: number[] = [];
    const next = (i: number) => { seen.push(i); return { say: `Question ${i}`, text: `Q${i}`, answer: '1', input: 'choice' as const, choices: ['1', '2', '3'], skill: 'x' }; };
    const close = openRound(document.body, { child, activity: 'maths3', source: { name: 'Meadow', colour: '#7BC74D', icon: '<svg></svg>', total: 5, skin: 'board', place: 'meadow', next } as never, onClose() {} } as never);
    await vi.waitFor(() => expect(document.querySelector('.skin-board')).toBeTruthy());
    await vi.advanceTimersByTimeAsync(1700); // he says hello first
    const right = () => { [...document.querySelectorAll<HTMLButtonElement>('.hw-choice')].find((b) => b.getAttribute('aria-label') === '1' || b.textContent === '1')!.click(); };
    return { close, seen, right };
  };
  it('then goes on by itself, or at a tap', async () => {
    for (const tap of [false, true]) {
      forgetSilly();
      const { close, seen, right } = await play();
      right(); await vi.advanceTimersByTimeAsync(1100);
      expect(seen).toHaveLength(2);
      right(); await vi.advanceTimersByTimeAsync(1100);
      expect(seen, 'waiting').toHaveLength(2);
      expect(document.querySelector('.bd-fidget')).toBeTruthy();
      if (tap) right(); // even on an answer button, it answers nothing
      else await vi.advanceTimersByTimeAsync(2500);
      expect(seen).toHaveLength(3);
      expect(document.querySelector('.bd-fidget')).toBeNull();
      await vi.advanceTimersByTimeAsync(4000);
      expect(seen, 'only once').toHaveLength(3);
      close();
      document.body.replaceChildren();
    }
  });
});
