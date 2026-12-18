import { describe, expect, it } from 'vitest';
import { describeDay, describeDifference, formatCoordinates, isNauticalZone } from './format';

describe('geography format', () => {
  it('formats coordinates with hemispheres in Spanish', () => {
    expect(formatCoordinates(-34.6037, -58.3816)).toBe('34,60° S · 58,38° O');
    expect(formatCoordinates(51.5, 0.12)).toBe('51,50° N · 0,12° E');
  });

  it('describes offsets relative to the user', () => {
    expect(describeDifference(0)).toBe('Misma hora que vos');
    expect(describeDifference(180)).toBe('3 h más que vos');
    expect(describeDifference(-30)).toBe('30 min menos que vos');
    expect(describeDifference(345)).toBe('5 h 45 min más que vos');
  });

  it('recognises nautical sea zones', () => {
    expect(isNauticalZone('Etc/GMT+2')).toBe(true);
    expect(isNauticalZone('Etc/GMT-12')).toBe(true);
    expect(isNauticalZone('Etc/UTC')).toBe(false);
    expect(isNauticalZone('America/Sao_Paulo')).toBe(false);
  });

  it('names the calendar day', () => {
    expect(describeDay(1)).toBe('mañana');
    expect(describeDay(-1)).toBe('ayer');
    expect(describeDay(0)).toBeNull();
  });
});
