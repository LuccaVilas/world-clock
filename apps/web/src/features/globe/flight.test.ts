import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';
import { cameraMachine, easeInOutCubic, flightDurationMs, flightPose } from './flight';

describe('flightPose', () => {
  const from = new Vector3(5, 0, 0);
  const to = new Vector3(0, 0, -2.5);

  it('starts where the camera is and ends on the target', () => {
    expect(flightPose(from, to, 0).distanceTo(from)).toBeLessThan(1e-9);
    expect(flightPose(from, to, 1).distanceTo(to)).toBeLessThan(1e-9);
  });

  it('turns along a great circle and never dips towards the Earth', () => {
    for (let t = 0; t <= 1; t += 0.05) {
      const p = flightPose(from, to, t);
      expect(p.y).toBeCloseTo(0, 9);
      expect(p.length()).toBeGreaterThanOrEqual(2.5 - 1e-9);
    }
  });

  it('rises mid-flight on long routes', () => {
    const far = new Vector3(-3, 0, 0);
    const start = new Vector3(3, 0.001, 0);
    expect(flightPose(start, far, 0.5).length()).toBeGreaterThan(3.5);
  });

  it('only zooms when the direction does not change', () => {
    const p = flightPose(new Vector3(0, 4, 0), new Vector3(0, 2, 0), 0.5);
    expect(p.x).toBe(0);
    expect(p.y).toBeCloseTo(3, 9);
  });
});

describe('timing', () => {
  it('eases symmetrically', () => {
    expect(easeInOutCubic(0)).toBe(0);
    expect(easeInOutCubic(0.5)).toBe(0.5);
    expect(easeInOutCubic(1)).toBe(1);
    expect(easeInOutCubic(0.25) + easeInOutCubic(0.75)).toBeCloseTo(1, 12);
  });

  it('scales with the angle and respects reduced motion', () => {
    expect(flightDurationMs(0, false)).toBe(900);
    expect(flightDurationMs(Math.PI, false)).toBe(1800);
    expect(flightDurationMs(10, false)).toBe(1800);
    expect(flightDurationMs(Math.PI, true)).toBe(0);
  });
});

describe('camera machine', () => {
  const flight = {
    target: { kind: 'place' as const, latDeg: -34.6, lonDeg: -58.4, distance: 2.6 },
    from: new Vector3(5, 0, 0),
    startedAtMs: 0,
    durationMs: 1000,
  };

  it('flies, arrives and frees the camera', () => {
    const actor = createActor(cameraMachine).start();
    actor.send({ type: 'FLY_TO', flight });
    expect(actor.getSnapshot().value).toBe('flying');
    expect(actor.getSnapshot().context.flight).toBe(flight);
    actor.send({ type: 'ARRIVED' });
    expect(actor.getSnapshot().value).toBe('free');
    expect(actor.getSnapshot().context.flight).toBeNull();
  });

  it('gives control back when the user grabs the globe mid-flight', () => {
    const actor = createActor(cameraMachine).start();
    actor.send({ type: 'FLY_TO', flight });
    actor.send({ type: 'USER_INPUT' });
    expect(actor.getSnapshot().value).toBe('free');
  });

  it('retargets a flight in progress', () => {
    const actor = createActor(cameraMachine).start();
    actor.send({ type: 'FLY_TO', flight });
    const next = { ...flight, startedAtMs: 500 };
    actor.send({ type: 'FLY_TO', flight: next });
    expect(actor.getSnapshot().context.flight).toBe(next);
  });

  it('ignores stray input while free', () => {
    const actor = createActor(cameraMachine).start();
    actor.send({ type: 'USER_INPUT' });
    actor.send({ type: 'ARRIVED' });
    expect(actor.getSnapshot().value).toBe('free');
  });
});
