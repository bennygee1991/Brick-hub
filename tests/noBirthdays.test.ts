import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

// The family rule: no birthday content or wording anywhere the children can see.
const root = resolve(__dirname, '..');
const files = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? files(p) : /\.(ts|css|html|json|tmj)$/.test(n) ? [p] : [];
});

it('has no birthday lines in the app', () => {
  const all = [...['src', 'homework', 'bricktown', 'bible', 'railway'].flatMap((d) => files(join(root, d))),
    ...readdirSync(root).filter((n) => n.endsWith('.html')).map((n) => join(root, n))];
  expect(all.length).toBeGreaterThan(200);
  expect(all.filter((f) => /birthday/i.test(readFileSync(f, 'utf8')))).toEqual([]);
});
