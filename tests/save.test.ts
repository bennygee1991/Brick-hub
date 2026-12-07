import { describe, expect, it } from 'vitest';
import { LEGACY_KEY, SAVE_KEY, loadSave, migrateV1, type Store } from '../src/core/save';

function memStore(init: Record<string, string> = {}): Store & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
}

describe('migrating the old bricktown_v1 save', () => {
  it('brings over players, emoji avatars and per-player coins', () => {
    const v1 = {
      players: [
        { name: 'Mia', avatar: '🦄', coins: 340, items: ['Rainbow', 'Fountain'] },
        { name: 'Leo', avatar: '🦖', coins: 125, scores: { turbo: 900, bolt: 3 } },
      ],
      current: 1,
      muted: true,
    };
    const s = migrateV1(v1);
    expect(s.players.map((p) => [p.name, p.animal, p.coins])).toEqual([['Mia', 'unicorn', 340], ['Leo', 'dragon', 125]]);
    expect(s.players[0].shop.map((i) => i.id)).toEqual(['rainbow', 'fountain']);
    expect(s.players[1].scores.map((x) => [x.game, x.value])).toEqual([['turbo', 900], ['bolt', 3]]);
    expect(s.activePlayerId).toBe(s.players[1].id);
    expect(s.settings.muted).toBe(true);
    expect(s.legacyV1).toEqual(v1);
  });

  it('handles profiles keyed by id, shared coins and a shared scoreboard', () => {
    const s = migrateV1({
      profiles: { a: { name: 'Ava', emoji: '🐼' }, b: { name: 'Sam', emoji: '🤖' } },
      coins: 50,
      scores: [{ player: 'Sam', game: 'Star Patrol', score: 1200 }, { player: 'Ava', game: 'Turbo Tracks', score: 41.5 }],
    });
    expect(s.players.map((p) => p.animal)).toEqual(['panda', 'robot']);
    expect(s.players[0].coins).toBe(50);
    expect(s.players[1].scores[0]).toMatchObject({ game: 'comet', value: 1200 });
    expect(s.players[0].scores[0]).toMatchObject({ game: 'turbo', value: 41.5 });
  });

  it('keeps the old car setup for Turbo Town', () => {
    const s = migrateV1({ players: [{ name: 'Leo', car: { colour: 'red', spoiler: 2 } }] });
    expect(s.players[0].games.turbo).toEqual({ legacyCar: { colour: 'red', spoiler: 2 } });
  });

  it('caps at 6 players and survives junk', () => {
    expect(migrateV1({ players: Array.from({ length: 9 }, (_, i) => ({ name: `P${i}` })) }).players).toHaveLength(6);
    expect(migrateV1('not json').players).toEqual([]);
    expect(migrateV1(null).players).toEqual([]);
  });

  it('loadSave migrates once, writes v2 and leaves v1 untouched', () => {
    const old = JSON.stringify({ players: [{ name: 'Mia', coins: 7 }] });
    const store = memStore({ [LEGACY_KEY]: old });
    const first = loadSave(store);
    expect(first.players[0]).toMatchObject({ name: 'Mia', coins: 7 });
    expect(store.data[LEGACY_KEY]).toBe(old);
    expect(JSON.parse(store.data[SAVE_KEY]).players[0].name).toBe('Mia');
    // Second load reads v2, not v1 again
    store.data[LEGACY_KEY] = JSON.stringify({ players: [{ name: 'Changed' }] });
    expect(loadSave(store).players[0].name).toBe('Mia');
  });

  it('a broken v2 save is set aside instead of crashing', () => {
    const store = memStore({ [SAVE_KEY]: '{oops' });
    expect(loadSave(store).players).toEqual([]);
    expect(Object.keys(store.data).some((k) => k.startsWith(`${SAVE_KEY}_broken_`))).toBe(true);
  });
});
