import { describe, expect, it } from 'vitest';
import { bestClockOffset, createFixedClock, createSystemClock, estimateClockOffset } from './clock';

describe('createSystemClock', () => {
  it('applies the offset to the host clock', () => {
    const clock = createSystemClock(-180_000, () => 1_000_000);
    expect(clock.now()).toBe(820_000);
  });

  it('returns whole milliseconds even with a fractional offset', () => {
    expect(createSystemClock(0.5, () => 10).now()).toBe(11);
    expect(Number.isInteger(createSystemClock(-12.25, () => 1000).now())).toBe(true);
  });

  it('defaults to no offset', () => {
    const clock = createSystemClock(undefined, () => 42);
    expect(clock.now()).toBe(42);
  });
});

describe('createFixedClock', () => {
  it('always returns the same instant', () => {
    const clock = createFixedClock(123);
    expect(clock.now()).toBe(123);
    expect(clock.now()).toBe(123);
  });
});

describe('estimateClockOffset', () => {
  it('detects a host clock running 3 minutes fast', () => {
    // Host sent at 10:03:00.000, server answered 10:00:00.050, host received 10:03:00.100.
    const offset = estimateClockOffset({
      sentAtMs: 180_000,
      serverTimeMs: 50,
      receivedAtMs: 180_100,
    });
    expect(offset).toBe(-180_000);
  });

  it('rejects samples that go back in time', () => {
    expect(() => estimateClockOffset({ sentAtMs: 10, serverTimeMs: 0, receivedAtMs: 5 })).toThrow(
      RangeError,
    );
  });
});

describe('bestClockOffset', () => {
  it('prefers the sample with the shortest round trip', () => {
    const offset = bestClockOffset([
      { sentAtMs: 0, serverTimeMs: 1_000, receivedAtMs: 800 }, // 800 ms round trip
      { sentAtMs: 0, serverTimeMs: 520, receivedAtMs: 40 }, // 40 ms round trip
    ]);
    expect(offset).toBe(500);
  });

  it('requires at least one sample', () => {
    expect(() => bestClockOffset([])).toThrow(RangeError);
  });
});
