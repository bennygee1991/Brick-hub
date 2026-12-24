import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/games/clickety-junction/scenes/shed3d', () => ({ mountShed: () => ({ setEngine() {}, add: () => ({ act() {} }), folk: {}, dispose() {} }) }));
vi.mock('../src/games/clickety-junction/play', () => ({ startDriving: vi.fn() }));
vi.mock('../src/games/clickety-junction/ui/yard', () => ({ openYard: vi.fn() }));
vi.mock('../src/games/clickety-junction/ui/shed', () => ({ openShed: vi.fn(() => ({ close() {} })) }));
const said = vi.hoisted(() => [] as string[]);
vi.mock('../src/homework/speech', () => ({ speak: (t: string) => { said.push(t); return Promise.resolve(); }, hush: vi.fn() }));

import game from '../src/games/clickety-junction/index';
import { openShed } from '../src/games/clickety-junction/ui/shed';
import { freshProgress, type CjProgress } from '../src/games/clickety-junction/core/progress';
import { PROFILES } from '../src/games/clickety-junction/data/schema';
import { sceneTimers } from '../src/core/timers';
import { initState } from '../src/core/state';
import { addPlayer } from '../src/core/profiles';
import { lookOf, owns } from '../src/core/look';
import type { Profile } from '../src/core/types';
import { clicketyRows } from '../src/app/clicketyStage';

let player: Profile;
const open = (over: Partial<CjProgress> = {}, extra: object = {}) => {
  player.games.clickety = { ...freshProgress(PROFILES.junior), ...over };
  const box = document.createElement('div'); document.body.append(box);
  game.start(box, player, { finish() {}, menu() {}, exit() {}, setMenuExtras() {}, timers: sceneTimers(), ...extra } as never);
  return box;
};
beforeEach(() => {
  vi.useFakeTimers(); said.length = 0;
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  initState({ getItem: () => null, setItem: () => {} } as never);
  player = addPlayer('Robin', 'fox', '#E5484D'); player.child = 'ezra';
});
afterEach(() => { game.stop(); vi.useRealTimers(); vi.unstubAllGlobals(); document.body.replaceChildren(); });

describe('Clickety: the Engine Shed hub', () => {
  it('has four doors with names, a padlock with the stars it needs, and nothing "being built"', () => {
    const box = open();
    const doors = [...box.querySelectorAll<HTMLElement>('[data-door]')];
    expect(doors.map((d) => d.dataset.door)).toEqual(['drive', 'yard', 'shed', 'lines']);
    expect(box.textContent + box.innerHTML).not.toMatch(/being built|coming soon/i);
    expect(doors[3].textContent).toContain('30');
    doors[3].click();
    expect(said.at(-1)).toContain('30 stars');
    expect(said[0]).toBe('Clickety Junction! Where shall we go?');
    for (const b of box.querySelectorAll('button')) expect(b.getAttribute('aria-label')).toBeTruthy();
  });

  it('every button is at least 72 px, on a tablet and on a phone', () => {
    const css = [...open().querySelectorAll('style')].map((s) => s.textContent).join('\n');
    const sizes = [...css.matchAll(/\.(?:door|round)\{width:(?:clamp\()?(\d+)px[^;]*;height:(?:clamp\()?(\d+)px/g)].flatMap((m) => [Number(m[1]), Number(m[2])]);
    expect(sizes.length).toBe(8);
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(72);
  });

  it('arrows move between the doors, and a door opens its place', () => {
    const box = open();
    const at = () => (document.activeElement as HTMLElement).dataset.door;
    const key = (k: string) => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    expect(at()).toBe('drive');
    key('ArrowRight'); key('ArrowRight');
    expect(at()).toBe('shed');
    key('ArrowLeft'); key('ArrowLeft'); key('ArrowLeft');
    expect(at()).toBe('lines');
    box.querySelector<HTMLElement>('[data-door=shed]')!.click();
    expect(openShed).toHaveBeenCalled();
  });
});

describe("Clickety: the Driver's Cap", () => {
  it('is given once after a move up, and goes in the wardrobe', () => {
    let box = open({ stage: 2, capSeen: 1 });
    expect(box.querySelector('.capday')).toBeTruthy();
    vi.advanceTimersByTime(2000);
    expect(said).toContain("You've got your lever licence!");
    expect((player.games.clickety as CjProgress).capSeen).toBe(2);
    expect(owns(player, 'levercap')).toBe(true);
    expect(lookOf(player).hat?.id).toBe('levercap');
    box.querySelector<HTMLElement>('.capday button')!.click();
    expect(box.querySelector('.capday')).toBeNull();
    game.stop();
    box = document.createElement('div'); document.body.append(box);
    game.start(box, player, { finish() {}, menu() {}, exit() {}, setMenuExtras() {}, timers: sceneTimers() } as never);
    expect(box.querySelector('.capday')).toBeNull();
    expect(box.querySelector('.me .cj-cap')).toBeTruthy();
  });

  it('never takes off a hat the child chose', () => {
    player.look = { ...lookOf(player), hat: { id: 'cap', c: '#E5484D' } };
    open({ stage: 3, capSeen: 2 });
    expect(lookOf(player).hat?.id).toBe('cap');
    expect(owns(player, 'cabcap')).toBe(true);
  });

  it('nothing is kept when only looking round', () => {
    open({ stage: 2, capSeen: 1 }, { viewOnly: true });
    expect((player.games.clickety as CjProgress).capSeen).toBe(1);
    expect(owns(player, 'levercap')).toBe(false);
  });
});

describe('Grown-ups: the driving stage', () => {
  it('moves up only when ready, always down, and shows typed engine names', () => {
    player.games.clickety = { ...freshProgress(PROFILES.junior), looks: { tank: { name: 'Zoomy' } } };
    const rows = clicketyRows([player])!;
    const b = (t: string) => [...rows.querySelectorAll('button')].find((x) => x.textContent!.includes(t))!;
    expect(b('Move up').disabled).toBe(true);
    expect(rows.textContent).toContain('Zoomy');
    expect(rows.textContent).not.toContain('Ready to move up');
    (player.games.clickety as CjProgress).stageReady = true;
    const again = clicketyRows([player])!;
    expect(again.textContent).toContain('Ready to move up');
    [...again.querySelectorAll('button')].find((x) => x.textContent!.includes('Move up'))!.click();
    expect((player.games.clickety as CjProgress).stage).toBe(2);
    [...again.querySelectorAll('button')].find((x) => x.textContent!.includes('Move down'))!.click();
    expect((player.games.clickety as CjProgress).stage).toBe(1);
  });
  it('shows nothing for a player who has never driven', () => { delete player.games.clickety; expect(clicketyRows([player])).toBeNull(); });
});
