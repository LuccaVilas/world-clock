import { describe, expect, it } from 'vitest';
import { HIGHLIGHT_SLOTS, highlightValues } from './highlight';

describe('highlightValues', () => {
  it('is empty without a selection', () => {
    expect(highlightValues(null, [1, 2]).every((v) => v === 0)).toBe(true);
  });

  it('marks the selection at full strength and neighbours at 35%, shifted by one', () => {
    const values = highlightValues(4, [3, 7]);
    expect(values[5]).toBe(255);
    expect(values[4]).toBe(89);
    expect(values[8]).toBe(89);
    expect(values[0]).toBe(0);
  });

  it('keeps the selection when it is also listed as a neighbour', () => {
    expect(highlightValues(2, [2])[3]).toBe(255);
  });

  it('ignores ids that do not fit the lookup texture', () => {
    const values = highlightValues(HIGHLIGHT_SLOTS, [-1, HIGHLIGHT_SLOTS + 3]);
    expect(values.every((v) => v === 0)).toBe(true);
  });
});
