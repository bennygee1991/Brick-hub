import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tapJumpOf } from '../src/core/difficulty';
import { input } from '../src/core/input';
import { initState } from '../src/core/state';
import { ACTION_ICONS, touchControls, type TouchPad } from '../src/ui/touchControls';

let pad: TouchPad | null = null;
const root = () => document.body;
const press = (el: Element, type: string) => el.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true }), { pointerId: 4 }));
beforeEach(() => { initState(null); document.body.innerHTML = ''; });
afterEach(() => { pad?.(); pad = null; });

describe("Bolt's buttons", () => {
  it('the orange button turns into a Bonk and back', () => {
    pad = touchControls(root(), [{ button: 'b', label: 'Spin', colour: 'orange', small: true, size: 76 }, { button: 'a', label: 'Jump', colour: 'green', size: 96 }]);
    const [spin, jump] = root().querySelectorAll<HTMLElement>('.tbtn');
    expect([spin.style.getPropertyValue('--px'), jump.style.getPropertyValue('--px')]).toEqual(['76px', '96px']);
    pad.setButton('b', { icon: ACTION_ICONS.bonk, label: 'Bonk', glow: true });
    expect([spin.getAttribute('aria-label'), spin.parentElement!.textContent, spin.classList.contains('glow')]).toEqual(['Bonk', 'Bonk', true]);
    pad.setButton('b', { label: 'Spin', glow: false });
    expect([spin.getAttribute('aria-label'), spin.classList.contains('glow')]).toEqual(['Spin', false]);
    expect(jump.getAttribute('aria-label')).toBe('Jump');
  });

  it('tapping the right half jumps only when it is switched on', () => {
    pad = touchControls(root(), undefined);
    expect(root().querySelector('.tap-half')).toBeNull();
    pad();
    pad = touchControls(root(), undefined, { tapHalf: 'a' });
    const half = root().querySelector('.tap-half')!;
    press(half, 'pointerdown'); input.update();
    expect([input.held('a'), input.pressed('a')]).toEqual([true, true]);
    press(half, 'pointerup'); input.update();
    expect(input.held('a')).toBe(false);
    press(half, 'pointerdown'); pad(); pad = null; input.update(); input.update();
    expect(input.held('a')).toBe(false); // never left pressed
  });

  it('is on for Easy unless a grown-up says otherwise', () => {
    expect([tapJumpOf({ difficulty: 'easy' }), tapJumpOf({ difficulty: 'normal' }), tapJumpOf({ difficulty: 'easy', tapJump: false }), tapJumpOf({ difficulty: 'hard', tapJump: true })]).toEqual([true, false, false, true]);
  });
});
