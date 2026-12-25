import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hubArt, PLAN_STICKER } from '../src/homework/stickers';

const frames = (g: string) => Object.keys(JSON.parse(fs.readFileSync(`public/assets/sprites/classroom/${g}.json`, 'utf8')).frames).sort();

describe("the Homework Hub's own pictures", () => {
  it('has a Blender picture for the book, the stickers, the whiteboard cards and the glints', () => {
    expect(frames('book')).toEqual(['book_spread']);
    expect(frames('stickers')).toEqual(['hub_biscuit', 'hub_flowers', 'hub_plan', 'hub_ticket']);
    expect(frames('board')).toEqual(['board_card', 'board_crayon', 'board_empty', 'board_star']);
    expect(frames('fx')).toEqual(['glint_big', 'glint_white', 'glint_yellow']);
  });
  it('each classroom sticker keeps its drawing until its picture comes', () => {
    expect(PLAN_STICKER.art).toContain('<circle');
    const el = document.createElement('div');
    el.innerHTML = hubArt('ticket', '<svg viewBox="0 0 64 64"><path d="M0 0h9"/></svg>');
    expect(el.querySelector('g[data-ww]')!.getAttribute('data-ww')).toBe('classroom/stickers|hub_ticket|32 32 0.25');
    expect(el.querySelector('path')).toBeTruthy();
  });
});
