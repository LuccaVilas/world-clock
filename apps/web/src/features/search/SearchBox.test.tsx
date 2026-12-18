import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHome } from '../home/home';
import { clearCityCache } from './cities';
import { SearchBox } from './SearchBox';

const selectPlace = vi.fn();
const labelPoint = vi.fn(() => Promise.resolve({ latDeg: -34, lonDeg: -64 }));

vi.mock('../geography/selectPlace', () => ({
  selectPlace: (...args: unknown[]) => {
    selectPlace(...args);
  },
}));
vi.mock('../geography/regions', () => ({
  regions: () => ({
    searchRegions: (query: string) =>
      Promise.resolve(
        query.toLowerCase().startsWith('arg')
          ? {
              countries: [
                { kind: 'country', index: 7, iso: 'AR', en: 'Argentina', es: 'Argentina' },
              ],
              zones: [{ kind: 'zone', index: 3, tzid: 'America/Argentina/Cordoba' }],
            }
          : { countries: [], zones: [] },
      ),
    labelPoint,
  }),
}));

const CORDOBA = {
  id: 3860259,
  name: 'Córdoba',
  country: 'AR',
  admin1: 'Córdoba',
  lat: -31.4135,
  lon: -64.18105,
  population: 1428214,
  timeZone: 'America/Argentina/Cordoba',
};

function mockFetch(handler: (url: string) => Response | Promise<Response>) {
  vi.stubGlobal(
    'fetch',
    vi.fn((input: string) => Promise.resolve(handler(input))),
  );
}

beforeEach(() => {
  clearCityCache();
  selectPlace.mockClear();
  labelPoint.mockClear();
  useHome.setState({ home: null, confirmed: false, choosing: false });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const input = () => screen.getByRole('combobox', { name: 'Buscar ciudad, país o zona horaria' });

describe('SearchBox', () => {
  it('lists cities from the API with their local time, and flies to the one chosen', async () => {
    mockFetch((url) => {
      expect(url).toBe('/v1/search?q=cord&limit=6');
      return Response.json({ results: [CORDOBA] });
    });
    render(<SearchBox />);
    fireEvent.change(input(), { target: { value: 'Cord' } });
    const option = await screen.findByRole('option', { name: /Córdoba/ });
    expect(option.textContent).toMatch(/Córdoba, Argentina/);
    expect(option.textContent).toMatch(/\d\d:\d\d/);
    expect(input().getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    expect(input().getAttribute('aria-activedescendant')).toBe(option.id);
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(selectPlace).toHaveBeenCalledWith(CORDOBA.lat, CORDOBA.lon, 'Córdoba');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect((input() as HTMLInputElement).value).toBe('Córdoba');
  });

  it('groups countries and zones from the map and flies to a point inside them', async () => {
    mockFetch(() => Response.json({ results: [] }));
    render(<SearchBox />);
    fireEvent.change(input(), { target: { value: 'arg' } });
    expect(await screen.findByRole('group', { name: 'Países' })).toBeDefined();
    expect(screen.getByRole('group', { name: 'Zonas horarias' })).toBeDefined();
    fireEvent.click(screen.getByRole('option', { name: 'Argentina, País' }));
    await waitFor(() => {
      expect(selectPlace).toHaveBeenCalledWith(-34, -64);
    });
    expect(labelPoint).toHaveBeenCalledWith('country', 7);
  });

  it('puts the country first when the query is exactly its name', async () => {
    mockFetch(() => Response.json({ results: [CORDOBA] }));
    render(<SearchBox />);
    fireEvent.change(input(), { target: { value: 'Argentina' } });
    await screen.findByRole('option', { name: /Córdoba/ });
    const options = screen.getAllByRole('option');
    expect(options[0]?.getAttribute('aria-label')).toBe('Argentina, País');
    fireEvent.keyDown(input(), { key: 'Enter' });
    await waitFor(() => {
      expect(labelPoint).toHaveBeenCalledWith('country', 7);
    });
  });

  it('says so when city search is unavailable, instead of "no results"', async () => {
    mockFetch(() => new Response(null, { status: 503 }));
    render(<SearchBox />);
    fireEvent.change(input(), { target: { value: 'zzz' } });
    expect(await screen.findByText(/El buscador de ciudades no responde/)).toBeDefined();
  });

  it('reports an empty result and clears with Escape', async () => {
    mockFetch(() => Response.json({ results: [] }));
    render(<SearchBox />);
    fireEvent.change(input(), { target: { value: 'qwerty' } });
    expect(await screen.findByText('Nada coincide con «qwerty».')).toBeDefined();
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(input().getAttribute('aria-expanded')).toBe('false');
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect((input() as HTMLInputElement).value).toBe('');
  });

  it('focuses with the / key, but not while typing elsewhere', () => {
    render(
      <>
        <textarea aria-label="other" />
        <SearchBox />
      </>,
    );
    act(() => {
      fireEvent.keyDown(document.body, { key: '/' });
    });
    expect(document.activeElement).toBe(input());
    const other = screen.getByRole('textbox', { name: 'other' });
    other.focus();
    fireEvent.keyDown(other, { key: '/' });
    expect(document.activeElement).toBe(other);
  });

  it('sets home when a city is chosen from the welcome card', async () => {
    mockFetch(() => Response.json({ results: [CORDOBA] }));
    useHome.setState({ choosing: true });
    render(<SearchBox />);
    expect(input().getAttribute('placeholder')).toBe('Buscá tu ciudad…');
    fireEvent.change(input(), { target: { value: 'cor' } });
    fireEvent.click(await screen.findByRole('option', { name: /Córdoba/ }));
    expect(useHome.getState().home).toEqual({
      label: 'Córdoba',
      latDeg: CORDOBA.lat,
      lonDeg: CORDOBA.lon,
      timeZone: 'America/Argentina/Cordoba',
    });
    expect(useHome.getState().choosing).toBe(false);
  });
});
