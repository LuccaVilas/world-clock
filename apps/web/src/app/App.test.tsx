import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

// WebGL is not available in jsdom; the scene is covered by end-to-end tests.
vi.mock('../features/globe/GlobeCanvas', () => ({ GlobeCanvas: () => null }));

describe('App', () => {
  it('exposes the product name as the main heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'World Clock' })).toBeDefined();
  });

  it('shows the local time and the simulation status', () => {
    render(<App />);
    expect(screen.getByRole('region', { name: 'Tu hora local' })).toBeDefined();
    expect(screen.getByRole('button', { name: /Cámara fija/ })).toBeDefined();
  });
});
