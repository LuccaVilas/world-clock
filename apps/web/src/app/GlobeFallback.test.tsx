import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GlobeFallback } from './GlobeFallback';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GlobeFallback', () => {
  it('explains how to enable WebGL when the browser has none', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<GlobeFallback error={new Error('x')} retry={() => undefined} />);
    expect(screen.getByRole('alert').textContent).toMatch(/WebGL 2/);
    expect(screen.getByRole('alert').textContent).toContain('chrome://gpu');
  });

  it('shows the real error when WebGL works', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      {} as unknown as RenderingContext,
    );
    const retry = vi.fn();
    render(<GlobeFallback error={new TypeError('boom')} retry={retry} />);
    expect(screen.getByRole('alert').textContent).toContain('TypeError: boom');
    screen.getByRole('button', { name: 'Reintentar' }).click();
    expect(retry).toHaveBeenCalledOnce();
  });
});
