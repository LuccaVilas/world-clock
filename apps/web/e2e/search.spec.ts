import { expect, test } from '@playwright/test';

/** What GET /v1/search returns for these queries (real GeoNames rows). */
const CITIES: Record<string, object[]> = {
  cord: [
    {
      id: 3860259,
      name: 'Córdoba',
      country: 'AR',
      admin1: 'Córdoba',
      lat: -31.4135,
      lon: -64.18105,
      population: 1428214,
      timeZone: 'America/Argentina/Cordoba',
    },
  ],
};

test.beforeEach(async ({ page }) => {
  await page.route('**/v1/time', (route) =>
    route.fulfill({ status: 200, json: { serverTimeMs: Date.now() } }),
  );
  await page.route('**/v1/search?*', (route) => {
    const q = new URL(route.request().url()).searchParams.get('q') ?? '';
    return route.fulfill({ status: 200, json: { results: CITIES[q] ?? [] } });
  });
});

test.describe('search', () => {
  test('finds a city by keyboard and opens its place panel', async ({ page }) => {
    await page.goto('/');
    const box = page.getByRole('combobox', { name: 'Buscar ciudad, país o zona horaria' });
    await expect(box).toBeVisible();
    await page.keyboard.press('/');
    await expect(box).toBeFocused();
    await box.fill('Cord');
    await expect(page.getByRole('option', { name: /^Córdoba, Córdoba, Argentina/ })).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');

    const card = page.getByRole('region', { name: 'Lugar: Córdoba' });
    await expect(card).toBeVisible();
    await expect(card).toContainText('America/Argentina/Cordoba');
    await expect(page).toHaveURL(/lat=-31\.41/);
  });

  test('finds a country without the city API and flies inside it', async ({ page }) => {
    await page.route('**/v1/search?*', (route) => route.fulfill({ status: 503 }));
    await page.goto('/');
    const box = page.getByRole('combobox', { name: 'Buscar ciudad, país o zona horaria' });
    await box.fill('chile');
    await expect(page.getByText(/El buscador de ciudades no responde/)).toBeVisible();
    await page.getByRole('option', { name: 'Chile, País' }).click();
    const card = page.getByRole('region', { name: /^Lugar: Chile/ });
    await expect(card).toBeVisible();
    await expect(card).toContainText(/America\/(Santiago|Punta_Arenas)/);
  });
});

test.describe('welcome', () => {
  test.use({ timezoneId: 'America/Argentina/Cordoba' });

  test.beforeEach(async ({ page }) => {
    await page.route('**/v1/search?*', (route) =>
      route.fulfill({ status: 200, json: { results: CITIES.cord } }),
    );
  });

  test('confirms the place detected from the device zone and remembers it', async ({ page }) => {
    await page.goto('/');
    const welcome = page.getByRole('region', { name: '¿Desde dónde mirás?' });
    // Chrome reports the legacy alias of the device zone; the app must cope with it.
    await expect(welcome).toContainText(/America\/(Argentina\/)?Cordoba/);
    await page.getByRole('button', { name: 'Sí, estoy en Cordoba' }).click();
    await expect(welcome).toBeHidden();
    const card = page.getByRole('region', { name: 'Lugar: Córdoba' });
    await expect(card).toBeVisible();
    await expect(card).toContainText('Misma hora que vos');

    await page.goto('/');
    await expect(page.getByRole('combobox')).toBeVisible();
    await expect(welcome).toBeHidden();
  });
});
