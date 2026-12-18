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

test.describe('geography', () => {
  test('names the time zone and country under a click, and closes with Escape', async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const box = await page.locator('canvas').boundingBox();
    if (!box) throw new Error('no canvas');
    // The opening view always frames the Earth around the centre of the screen.
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

    const card = page.getByRole('region', { name: /^Selección:/ });
    await expect(card).toBeVisible();
    await expect(card).toContainText('IANA');
    await expect(card).toContainText(/UTC/);
    await page.keyboard.press('Escape');
    await expect(card).toBeHidden();
  });

  test('toggles each map layer from the keyboard', async ({ page }) => {
    await page.goto('/');
    for (const name of ['Zonas horarias', 'Fronteras políticas']) {
      const button = page.getByRole('button', { name });
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await button.focus();
      await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed', 'false');
    }
  });
});
