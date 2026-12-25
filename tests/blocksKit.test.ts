import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { GAME_ART } from '../src/core/gameArt';
import { KIT_NAMES } from '../src/games/blocks/kit';
import { B, BLOCK_COUNT } from '../src/games/blocks/world';

/** The list at the front of a .glb file: its nodes and its movements. */
function glb(path: string): { nodes: { name?: string }[]; animations?: { name?: string }[] } {
  const b = readFileSync(path);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
}

describe('Block Builder’s Blender kit', () => {
  it('has a node for every kind of block, and the little parts', () => {
    const have = new Set(glb('public/models/blocks/blocks_core.glb').nodes.map((n) => n.name));
    for (let k = 1; k < BLOCK_COUNT; k++) if (k !== B.Flower) expect(have, `block ${k}`).toContain(`block_${KIT_NAMES[k]}`);
    for (const n of ['stud', 'flower_stem', 'flower_bloom', 'flower_eye']) expect(have).toContain(n);
  });
  it('gives Digby every movement the game asks for', () => {
    const have = (glb('public/models/blocks/digby.glb').animations ?? []).map((a) => a.name);
    expect(have).toEqual(expect.arrayContaining(['idle', 'talk', 'peek', 'cheer', 'hold_hat', 'walk', 'dig', 'point', 'salute', 'yawn']));
    expect((glb('public/models/blocks/backdrop_meadow.glb').animations ?? []).map((a) => a.name)).toEqual(['crane_swing']);
  });
  it('loads when the game opens', () => { expect(GAME_ART.blocks).toEqual({ models: ['blocks'], some: [['shared', 'gem']] }); });
});
