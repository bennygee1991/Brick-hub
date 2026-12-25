import { beforeEach, describe, expect, it, vi } from 'vitest';
import { boardStars, type BoardJob } from '../src/games/comet/board';
import { nearestAhead } from '../src/games/comet/flight';
import { createCometHud } from '../src/games/comet/hud';
import { JOBS, jobStars } from '../src/games/comet/jobs';
import { cometSave } from '../src/games/comet/progress';
import { makeWeather } from '../src/games/comet/weather';
import { addPlayer } from '../src/core/profiles';
import type { Store } from '../src/core/save';
import { initState } from '../src/core/state';
import { showResults } from '../src/ui/results';

const mem = (): Store => { const d: Record<string, string> = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

describe('Little Courier', () => {
  beforeEach(() => initState(mem()));

  it('is kept in the save, and odd values are mended', () => {
    const p = addPlayer('Mia', 'fox');
    expect(cometSave(p).flight.style).toBeUndefined();
    for (const [raw, kept] of [['little', 'little'], ['captain', 'captain'], ['huge', undefined], [3, undefined]] as const) {
      p.games.comet = { flight: { style: raw } } as unknown as Record<string, unknown>;
      expect(cometSave(p).flight.style).toBe(kept);
    }
  });

  it('gives three stars however long it takes, and the Captain keeps the clock', () => {
    for (const j of JOBS) expect(jobStars(j, 9999, 3, true)).toBe(3);
    expect(jobStars(JOBS[0], 9999)).toBe(1);
    const job = { par: [10, 20], tag: 'fragile' } as unknown as BoardJob;
    expect([boardStars(job, 999, 5, true), boardStars(job, 999, 5)]).toEqual([3, 1]);
  });

  it('has no storms at all, and they come back for the Captain', () => {
    const w = makeWeather({ kind: 'ice', seed: 3, firstCalm: 1, fogMax: 1, windMax: 8, shakeMax: 1 });
    const fly = (secs: number) => { let most = 0, began = 0; for (let t = 0; t < secs; t += 0.1) { if (w.update(0.1, t, { x: 0, z: 0 })) began++; most = Math.max(most, w.fx.storm, w.fx.shake, Math.hypot(w.fx.wind.x, w.fx.wind.z)); } return [most, began]; };
    w.still(true); w.storm();
    expect(fly(300)).toEqual([0, 0]);
    w.still(false);
    expect(fly(120)[0]).toBeGreaterThan(0.5);
  });

  it('aims bubbles at the nearest bird in front', () => {
    const p = { x: 0, z: 0, h: 0 };
    const near = { x: 3, z: 12 }, far = { x: -2, z: 30 }, behind = { x: 0, z: -4 }, side = { x: 9, z: 2 };
    expect(nearestAhead(p, [far, behind, side, near])).toBe(near);
    expect(nearestAhead(p, [behind, side])).toBeNull();
    expect(nearestAhead(p, [far], Math.PI / 4, 20)).toBeNull();
    // Pointing the other way, across the wrap at half a turn
    expect(nearestAhead({ x: 0, z: 0, h: Math.PI }, [near, behind])).toBe(behind);
  });
});

describe('the flying screen', () => {
  const make = (little: boolean) => {
    const root = document.createElement('div'), onMap = vi.fn();
    document.body.replaceChildren(root);
    const hud = createCometHud(root, { onHome: () => {}, beam: true, onMap, little: () => little });
    hud.restyle();
    return { root, hud, onMap, chip: () => root.querySelector('.comet-goal')! };
  };
  const goal = { x: 0, y: 0, edge: false, close: false, metres: 824, icon: '<svg id="moon"></svg>' };

  it('puts the job, the place, how far and the clock in one chip', () => {
    const { hud, chip } = make(false);
    hud.job({ icon: '<svg id="cake"></svg>', text: 'Hootle Moon', time: 42 }); hud.bracket(goal);
    expect(chip().querySelectorAll('#cake, #moon')).toHaveLength(2);
    expect(chip().textContent).toBe('Hootle Moon820 m0:42');
    hud.job(null); hud.bracket(null);
    expect((chip() as HTMLElement).style.display).toBe('none');
    hud.dispose();
  });

  it('is pictures only for Little Courier, but still counts', () => {
    const { root, hud, chip } = make(true);
    hud.job({ icon: '<svg id="cake"></svg>', text: 'Hootle Moon', time: 42 }); hud.bracket(goal);
    expect(chip().textContent).toBe('');
    hud.job({ icon: '<svg></svg>', text: '2/3', time: 42 });
    expect(chip().textContent).toBe('2/3');
    expect(root.classList.contains('comet-little')).toBe(true);
    hud.dispose();
    expect(root.classList.contains('comet-little')).toBe(false);
  });

  it('opens the map from the radar once the Star Lanes are open', () => {
    const { root, hud, onMap } = make(false);
    const radar = root.querySelector<HTMLElement>('.comet-radar-btn')!;
    hud.showMap(false); radar.click();
    expect(onMap).not.toHaveBeenCalled();
    hud.showMap(true); radar.click();
    expect(onMap).toHaveBeenCalledTimes(1);
    hud.dispose();
  });
});

it('the results card shows a game’s own panel under the stars', () => {
  const root = document.createElement('div'), extra = document.createElement('p');
  const close = showResults(root, { headline: 'Delivered!', stars: 2, coins: 0, newInTown: [], onHome: () => {}, extra });
  expect(extra.closest('.results')).not.toBeNull();
  expect(root.querySelector('.stars')!.compareDocumentPosition(extra) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  close();
});
