import { describe, expect, it } from 'vitest';
import { difficultyOf, DIFFICULTY_ORDER, TUNES, tuneFor } from '../src/core/difficulty';
import { fmtClock, ghostAt, GhostRecorder, timeTargets } from '../src/core/timing';
import { addPlayer } from '../src/core/profiles';
import { addScore } from '../src/core/rewards';
import type { Store } from '../src/core/save';
import { initState } from '../src/core/state';
import { ghostFor, levelProgress } from '../src/games/platformer/progress';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

describe('Difficulty', () => {
  it('gets steadily harder from Easy to Expert', () => {
    const t = DIFFICULTY_ORDER.map(tuneFor);
    for (let i = 1; i < t.length; i++) {
      expect(t[i].pace).toBeGreaterThan(t[i - 1].pace);
      expect(t[i].hearts).toBeLessThanOrEqual(t[i - 1].hearts);
      expect(t[i].time).toBeLessThan(t[i - 1].time);
      expect(t[i].rival).toBeGreaterThanOrEqual(t[i - 1].rival);
    }
    expect(TUNES.easy.assist).toBe(true);
    expect(TUNES.normal.assist).toBe(false);
    expect(TUNES.expert.checkpoints).toBe(false);
    expect(TUNES.hard.restartLevel).toBe(true);
    expect(TUNES.normal.restartLevel).toBe(false);
  });

  it('maps old helper settings across, and keeps a chosen difficulty', () => {
    expect(difficultyOf({})).toBe('normal');
    expect(difficultyOf({ assist: true })).toBe('normal');
    expect(difficultyOf({ assist: false })).toBe('hard');
    expect(difficultyOf({ assist: true, difficulty: 'expert' })).toBe('expert');
    expect(difficultyOf({ difficulty: 'nonsense' as never })).toBe('normal');
  });

  it('tags new scores with the player\'s difficulty', () => {
    initState(mem());
    const p = addPlayer('Mia', 'fox');
    p.difficulty = 'hard';
    expect(addScore({ game: 'bolt', board: 'w1-1-time', value: 40, lowerIsBetter: true }, p).entry.difficulty).toBe('hard');
  });
});

describe('Timers', () => {
  it('formats clock times', () => {
    expect(fmtClock(0)).toBe('0:00.0');
    expect(fmtClock(9.25)).toBe('0:09.3');
    expect(fmtClock(83.4)).toBe('1:23.4');
    expect(fmtClock(119.96)).toBe('2:00.0');
  });

  it('finds my best and the family record to beat', () => {
    initState(mem());
    const mia = addPlayer('Mia', 'fox'), leo = addPlayer('Leo', 'panda');
    expect(timeTargets('bolt', 'w1-1-time', mia, [mia, leo])).toEqual({ mine: null, rival: null });
    addScore({ game: 'bolt', board: 'w1-1-time', value: 50, lowerIsBetter: true }, mia);
    addScore({ game: 'bolt', board: 'w1-1-time', value: 44.5, lowerIsBetter: true }, leo);
    addScore({ game: 'bolt', board: 'w1-1-time', value: 47, lowerIsBetter: true }, leo);
    const t = timeTargets('bolt', 'w1-1-time', mia, [mia, leo]);
    expect(t.mine).toBe(50);
    expect(t.rival?.value).toBe(44.5);
    expect(t.rival?.player.name).toBe('Leo');
  });
});

describe('Ghosts', () => {
  it('records a run and replays it smoothly, ending at the finish', () => {
    const r = new GhostRecorder();
    for (let i = 0; i <= 30; i++) r.add(i / 10, i, 1, -i * 2, 0.5);
    const g = r.done(3)!;
    expect(g.d.length).toBe(31 * 4);
    const mid = ghostAt(g, 1.05)!;
    expect(mid.x).toBeCloseTo(10.5, 1);
    expect(mid.z).toBeCloseTo(-21, 1);
    expect(mid.facing).toBeCloseTo(0.5, 2);
    expect(ghostAt(g, 5)).toBeNull();
  });

  it('races the fastest ghost in the family, naming whose it is', () => {
    initState(mem());
    const mia = addPlayer('Mia', 'fox'), leo = addPlayer('Leo', 'panda');
    expect(ghostFor(mia, [mia, leo], 'w1-1')).toBeNull();
    levelProgress(mia, 'w1-1').ghost = { t: 50, d: [0, 0, 0, 0, 1, 0, 0, 0] };
    expect(ghostFor(mia, [mia, leo], 'w1-1')?.who).toBeUndefined();
    levelProgress(leo, 'w1-1').ghost = { t: 41, d: [0, 0, 0, 0, 1, 0, 0, 0] };
    const g = ghostFor(mia, [mia, leo], 'w1-1')!;
    expect(g.t).toBe(41);
    expect(g.who).toBe('Leo');
  });
});

describe('Touch control choices', () => {
  it('default to medium, normal feel, right-handed, shown on touch', async () => {
    initState(mem());
    const { touchPrefs, touchClasses, STICK_THROW } = await import('../src/ui/touchControls');
    expect(touchPrefs()).toEqual({ size: 'medium', feel: 'normal', lefty: false, show: 'auto' });
    expect(touchClasses()).toBe('size-medium');
    expect(STICK_THROW.gentle).toBeGreaterThan(STICK_THROW.normal);
    expect(STICK_THROW.quick).toBeLessThan(STICK_THROW.normal);
  });

  it('follow what a grown-up picked, and keep it after a reload', async () => {
    const store = mem();
    const { getSave, commit } = await import('../src/core/state');
    initState(store);
    Object.assign(getSave().settings, { controlSize: 'large', stickFeel: 'gentle', lefty: true, touchShow: 'always' });
    commit();
    initState(store);
    const { touchPrefs, touchClasses, touchVisible } = await import('../src/ui/touchControls');
    expect(touchPrefs()).toEqual({ size: 'large', feel: 'gentle', lefty: true, show: 'always' });
    expect(touchClasses()).toBe('size-large lefty');
    expect(touchVisible()).toBe(true);
    getSave().settings.touchShow = 'off';
    expect(touchVisible()).toBe(false);
  });
});

describe('Render budget (keeps tablets cool)', () => {
  it('caps pixels and frames in Battery saver, keeping action games smooth', async () => {
    const { renderBudget } = await import('../src/core/engine');
    const calm = renderBudget(true, true, false, 3);
    expect(calm.pixelRatio).toBe(1.5);
    expect(calm.fps).toBe(30);
    expect(calm.antialias).toBe(false);
    expect(calm.shadowSize).toBe(1024);
    const action = renderBudget(true, true, true, 3);
    expect(action.fps).toBe(60);
    expect(action.pixelRatio).toBe(1.5);
    const desktop = renderBudget(true, false, false, 2);
    expect(desktop).toMatchObject({ pixelRatio: 2, fps: 60, antialias: true, shadowSize: 2048 });
    expect(renderBudget(false, false, true, 3).pixelRatio).toBe(1);
  });
});
