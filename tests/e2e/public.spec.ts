import { expect, test } from '@playwright/test';

test.describe('Public marketing site', () => {
  test('landing page presents RehobothWealth and navigates to key public pages', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/RehobothWealth/);
    await expect(page.getByRole('heading', { name: /Your wealth stays yours/i })).toBeVisible();

    const nav = page.getByRole('navigation', { name: 'Primary' });
    await nav.getByRole('link', { name: 'Features' }).click();
    await expect(page).toHaveURL(/\/features$/);
    await expect(page.getByRole('heading', { name: /One interface for oversight/i })).toBeVisible();

    await nav.getByRole('link', { name: 'Security' }).click();
    await expect(page).toHaveURL(/\/security$/);
    await expect(page.getByText(/do not claim.*independent audit|audit/i).first()).toBeVisible();

    await nav.getByRole('link', { name: 'Pricing' }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByRole('heading', { name: /No invented plans/i })).toBeVisible();
  });

  test('landing CTA leads to wallet connection with active network visible', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Connect wallet' }).first().click();

    await expect(page).toHaveURL(/\/connect-wallet$/);
    await expect(
      page.getByRole('heading', { name: /Connect Freighter to enter your dashboard/i }),
    ).toBeVisible();
    await expect(page.getByText('Stellar Testnet').first()).toBeVisible();
  });

  test('unknown routes show the not-found page', async ({ page }) => {
    const response = await page.goto('/this-route-does-not-exist');
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole('heading', { name: /This page could not be found/i }),
    ).toBeVisible();
  });
});
