import { expect, test } from '@playwright/test';
import { mockUnauthenticated, setSessionCookie } from './helpers';

test.describe('Protected dashboard routes', () => {
  test('redirects unauthenticated visitors to wallet connection with the attempted path', async ({
    page,
  }) => {
    await mockUnauthenticated(page);
    await page.goto('/dashboard');

    await expect(page).toHaveURL(/\/connect-wallet\?next=%2Fdashboard$/);
    await expect(
      page.getByRole('heading', { name: /Connect Freighter to enter your dashboard/i }),
    ).toBeVisible();
    await expect(page.getByText('Stellar Testnet').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: /Portfolio command center/i })).toHaveCount(0);
  });

  test('preserves the attempted path for nested protected routes', async ({ page }) => {
    await mockUnauthenticated(page);
    await page.goto('/analytics');

    await expect(page).toHaveURL(/\/connect-wallet\?next=%2Fanalytics$/);
  });

  test('offers a retry and safe exit when the session check fails', async ({ page }) => {
    await setSessionCookie(page);
    await page.route('**/api/session', (route) =>
      route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Bad Gateway',
          message: 'Session lookup failed.',
        }),
      }),
    );

    await page.goto('/dashboard');

    await expect(page.getByText('Session check failed')).toBeVisible();
    await expect(page.getByRole('button', { name: /retry/i })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Return home' })).toHaveAttribute('href', '/');
  });
});
