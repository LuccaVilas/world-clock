import { describe, expect, it } from 'vitest';
import {
  describeDay,
  describeDifference,
  formatCoordinates,
  formatDuration,
  formatKm,
  isNauticalZone,
} from './format';

describe('geography format', () => {
  it('formats coordinates with hemispheres in each language', () => {
    expect(formatCoordinates(-34.6037, -58.3816)).toBe('34,60° S · 58,38° O');
    expect(formatCoordinates(51.5, 0.12)).toBe('51,50° N · 0,12° E');
    expect(formatCoordinates(-34.6037, -58.3816, 'en')).toBe('34.60° S · 58.38° W');
  });

  it('describes offsets relative to the user', () => {
    expect(describeDifference(0)).toBe('Misma hora que vos');
    expect(describeDifference(180)).toBe('3 h más que vos');
    expect(describeDifference(-30)).toBe('30 min menos que vos');
    expect(describeDifference(345)).toBe('5 h 45 min más que vos');
    expect(describeDifference(-180, 'en')).toBe('3 h behind you');
  });

  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0 min');
    expect(formatDuration(-90)).toBe('1 h 30 min');
  });

  it('recognises nautical sea zones', () => {
    expect(isNauticalZone('Etc/GMT+2')).toBe(true);
    expect(isNauticalZone('Etc/GMT-12')).toBe(true);
    expect(isNauticalZone('Etc/UTC')).toBe(false);
    expect(isNauticalZone('America/Sao_Paulo')).toBe(false);
  });

  it('names the calendar day', () => {
    expect(describeDay(1)).toBe('mañana');
    expect(describeDay(-1, 'en')).toBe('yesterday');
    expect(describeDay(0)).toBeNull();
  });

  it('formats kilometres per locale', () => {
    expect(formatKm(10041.4)).toBe('10.041');
    expect(formatKm(10041.4, 'en')).toBe('10,041');
    expect(formatKm(3.21, 'en')).toBe('3.2');
  });
});
