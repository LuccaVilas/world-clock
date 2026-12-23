import { createFixedClock } from '@world-clock/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSimulation } from '../../simulation/store';
import { cityFromTimeZone } from './format';
import { Hud } from './Hud';

describe('cityFromTimeZone', () => {
  it('turns an IANA identifier into a readable city', () => {
    expect(cityFromTimeZone('America/Argentina/Buenos_Aires')).toBe('Buenos Aires');
    expect(cityFromTimeZone('UTC')).toBe('UTC');
  });
});

describe('Hud', () => {
  beforeEach(() => {
    useSimulation.setState({
      clock: createFixedClock(Date.parse('2026-12-17T21:00:00Z')),
      clockSource: 'server',
      cameraAnchor: 'space',
    });
  });

  it('shows the time from the simulation clock, not the host clock', () => {
    render(<Hud />);
    const time = screen.getByRole('region', { name: 'Tu hora local' }).querySelector('time');
    expect(time?.getAttribute('dateTime')).toBe('2026-12-17T21:00:00.000Z');
  });

  it('toggles the camera anchor', () => {
    render(<Hud />);
    const button = screen.getByRole('button', { name: 'Cámara fija en el espacio' });
    fireEvent.click(button);
    expect(useSimulation.getState().cameraAnchor).toBe('earth');
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('says when the device clock is being used', () => {
    useSimulation.setState({ clockSource: 'host' });
    render(<Hud />);
    expect(screen.getByText(/reloj del dispositivo/)).toBeDefined();
  });
});
