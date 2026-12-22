import { describe, expect, it } from 'vitest';
import { coinRow, coinsFilled } from '../src/games/turbo/ui/pictures';
import { COUNT, cardLine, finishLine } from '../src/games/turbo/ui/say';

describe('Turbo Town without reading', () => {
  it('a row of coins only fills up when there is really enough', () => {
    expect(coinsFilled(0, 300, 10)).toBe(0);
    expect(coinsFilled(150, 300, 10)).toBe(5);
    expect(coinsFilled(299, 300, 10)).toBe(9);
    expect(coinsFilled(300, 300, 10)).toBe(10);
    expect(coinsFilled(9000, 300, 10)).toBe(10);
    const row = coinRow(150, 300);
    expect(row.children.length).toBe(10);
    expect(row.querySelectorAll('.empty').length).toBe(5);
  });
  it('the finish is always a happy line, whatever the place', () => {
    expect(finishLine()).toContain('You did it');
    expect(finishLine(1)).toContain('first');
    expect(finishLine(2)).toBe('You came second! Brilliant!');
    expect(finishLine(6)).toBe('You came sixth! Great driving!');
    expect(COUNT).toHaveLength(3);
  });
  it('a card reads out its title and then its line', () => {
    expect(cardLine('Garage', 'Upgrade your car.')).toBe('Garage. Upgrade your car.');
    expect(cardLine('You did it!', 'Again?')).toBe('You did it! Again?');
  });
});
