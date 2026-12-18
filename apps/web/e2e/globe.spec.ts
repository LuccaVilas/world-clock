import { expect, test } from '@playwright/test';

/**
 * Console noise that does not come from this application: React Three Fiber still uses the
 * deprecated THREE.Clock, and SwiftShader (software WebGL in CI) reports driver stalls.
 */
const THIRD_PARTY_NOISE = [/THREE\.Clock: This module has been deprecated/, /GL Driver Message/];
const isOwnMessage = (text: string) => !THIRD_PARTY_NOISE.some((re) => re.test(text));

/**
 * `vite preview` runs without the API, so the time endpoint is answered here. The suite must not
 * depend on whether a local wrangler happens to be listening on :8787.
 */
test.beforeEach(async ({ page }) => {
  await page.route('**/v1/time', (route) =>
    route.fulfill({
      status: 200,
      headers: { 'cache-control': 'no-store' },
      json: { serverTimeMs: Date.now() },
    }),
  );
});

test.describe('living globe', () => {
  test('renders the globe with no console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if ((msg.type() === 'error' || msg.type() === 'warning') && isOwnMessage(msg.text())) {
        errors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');
    await expect(page.locator('canvas')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Tu hora local' })).toBeVisible();
    // Let textures and the star catalogue arrive.
    await page.waitForLoadState('networkidle');

    expect(errors).toEqual([]);
  });

  test('keeps the camera anchor toggle reachable by keyboard', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: /Cámara fija/ });
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  test('derives the clock from absolute time after the tab sleeps', async ({ page }) => {
    // No server time here: the fake page clock is the only source of truth.
    await page.unroute('**/v1/time');
    await page.route('**/v1/time', (route) => route.abort());
    await page.clock.install({ time: new Date('2026-12-17T21:00:00Z') });
    await page.goto('/');
    const time = page.getByRole('region', { name: 'Tu hora local' }).locator('time');
    await expect(time).toHaveAttribute('datetime', /2026-12-17T21:00:0\d/);
    // Jump six hours without running any timers in between, as a throttled tab would.
    await page.clock.setSystemTime(new Date('2026-12-18T03:00:00Z'));
    await page.clock.runFor(1500);
    await expect(time).toHaveAttribute('datetime', /2026-12-18T03:00:0\d/);
  });
});
