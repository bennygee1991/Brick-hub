import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseList } from '../src/core/sprites';
import { MACHINES } from '../src/homework/workshop/machines';

const pub = (p: string) => resolve(__dirname, '../public/assets/sprites/homework', p);
const list = (g: string) => parseList(JSON.parse(readFileSync(pub(`${g}.json`), 'utf8')));

describe('the workshop machines from Blender', () => {
  it('has every machine awake, asleep and at work, at both sizes', () => {
    const rest = list('workshop_machines'), work = list('workshop_machines_work');
    for (const m of MACHINES) {
      expect(rest.frames[`${m.id}_open`], m.id).toBeTruthy();
      expect(rest.frames[`${m.id}_locked`], m.id).toBeTruthy();
      expect(work.anims[`${m.id}_work`], m.id).toMatchObject({ loop: true });
      expect(work.anims[`${m.id}_work`].frames, m.id).toHaveLength(4);
    }
    for (const g of ['workshop_machines', 'workshop_machines_work']) for (const s of ['1x', '2x']) expect(existsSync(pub(`${g}@${s}.webp`))).toBe(true);
  });
});
