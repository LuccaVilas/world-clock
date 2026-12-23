import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSelection } from '../geography/selection';
import { clearCityCache } from '../search/cities';
import { useHome } from './home';
import { Welcome } from './Welcome';

const selectPlace = vi.fn();
vi.mock('../geography/selectPlace', () => ({
  selectPlace: (...args: unknown[]) => {
    selectPlace(...args);
  },
}));
vi.mock('../geography/regions', () => ({
  regions: () => ({
    locate: () => Promise.resolve({ zone: { tzid: 'Europe/Madrid' }, country: null }),
    zoneLabelPoint: () =>
      Promise.resolve({ latDeg: 1, lonDeg: 2, tzid: 'America/Argentina/Cordoba' }),
  }),
}));

beforeEach(() => {
  selectPlace.mockClear();
  clearCityCache();
  useHome.setState({ home: null, confirmed: false, choosing: false });
  useSelection.setState({ selection: null });
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
    timeZone: 'America/Argentina/Cordoba',
  } as Intl.ResolvedDateTimeFormatOptions);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Welcome', () => {
  it('offers the city named by the device zone and saves it as home', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          Response.json({
            results: [
              {
                id: 1,
                name: 'Córdoba',
                country: 'AR',
                admin1: 'Córdoba',
                lat: -31.4,
                lon: -64.2,
                population: 1,
                timeZone: 'America/Argentina/Cordoba',
              },
            ],
          }),
        ),
      ),
    );
    render(<Welcome />);
    expect(screen.getByRole('heading', { name: '¿Desde dónde mirás?' })).toBeDefined();
    expect(screen.getByText(/America\/Argentina\/Cordoba \(UTC−3\)/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Sí, estoy en Cordoba' }));
    await waitFor(() => {
      expect(useHome.getState().home?.label).toBe('Córdoba');
    });
    expect(selectPlace).toHaveBeenCalledWith(-31.4, -64.2, 'Córdoba');
  });

  it('falls back to a point inside the zone, labelled as the zone, without the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(null, { status: 503 }))),
    );
    render(<Welcome />);
    fireEvent.click(screen.getByRole('button', { name: 'Sí, estoy en Cordoba' }));
    await waitFor(() => {
      expect(useHome.getState().home).toEqual({
        label: 'Cordoba (zona)',
        latDeg: 1,
        lonDeg: 2,
        timeZone: 'America/Argentina/Cordoba',
      });
    });
  });

  it('uses the exact location, with the zone found on the map', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (ok: PositionCallback) => {
          ok({ coords: { latitude: 40.4, longitude: -3.7 } } as GeolocationPosition);
        },
      },
    });
    render(<Welcome />);
    fireEvent.click(screen.getByRole('button', { name: 'Usar mi ubicación exacta' }));
    await waitFor(() => {
      expect(useHome.getState().home).toEqual({
        label: 'Mi ubicación',
        latDeg: 40.4,
        lonDeg: -3.7,
        timeZone: 'Europe/Madrid',
      });
    });
  });

  it('hands over to the search bar, and hides once home is known', () => {
    const { rerender } = render(<Welcome />);
    fireEvent.click(screen.getByRole('button', { name: 'Elegir otra ciudad' }));
    expect(useHome.getState().choosing).toBe(true);
    rerender(<Welcome />);
    expect(screen.queryByRole('heading', { name: '¿Desde dónde mirás?' })).toBeNull();
  });
});
