import { expect, test } from '@playwright/test';
import { mockAuthenticated } from './helpers';

test.describe('Authenticated dashboard journeys', () => {
  test('dashboard renders backend analytics without fabricating valuations', async ({ page }) => {
    await mockAuthenticated(page);
    await page.goto('/dashboard');

    await expect(page.getByRole('heading', { name: 'Portfolio command center' })).toBeVisible();
    await expect(
      page.getByText('Fiat valuations and performance charts are unavailable'),
    ).toBeVisible();
    await expect(page.getByText('Stellar Lumens').first()).toBeVisible();
    await expect(page.getByText('Confirmed balances by asset')).toBeVisible();
    await expect(page.getByText(/No market prices or fiat valuation is available/i)).toBeVisible();
  });

  test('dashboard shows an error state when analytics loading fails', async ({ page }) => {
    await mockAuthenticated(page, { failOverview: true });
    await page.goto('/dashboard');

    await expect(page.getByText('Could not load dashboard analytics')).toBeVisible();
    await expect(page.getByRole('button', { name: /retry/i })).toBeVisible();
  });

  test('analytics page exposes lifecycle counts and CSV export', async ({ page }) => {
    await mockAuthenticated(page);
    await page.goto('/analytics');

    await expect(page.getByRole('heading', { name: /Analytics/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export lifecycle CSV' })).toBeVisible();
    await expect(page.getByText(/No market prices or fiat valuation is available/i)).toBeVisible();
  });

  test('AI assistant answers locally with citations and recommendations', async ({ page }) => {
    await mockAuthenticated(page);
    await page.goto('/ai-assistant');

    await expect(
      page.getByText(/Local deterministic assistant — generative AI endpoints are not implemented/),
    ).toBeVisible();

    const prompt = page.getByRole('button', { name: 'Explain my portfolio data' });
    await expect(prompt).toBeEnabled();
    await prompt.click();

    await expect(page.getByText('Portfolio data explanation')).toBeVisible();
    await expect(page.getByText(/Analytics overview: GET \/analytics\/overview/)).toBeVisible();

    const input = page.getByLabel('Ask a question about your data');
    await input.fill('What are my next steps?');
    await input.press('Enter');
    await expect(page.getByText('Review pending transaction intents').first()).toBeVisible();
    await expect(page.getByText('Requires approval').first()).toBeVisible();
  });

  test('notifications marks a delivered unread notification as read', async ({ page }) => {
    await mockAuthenticated(page);
    await page.goto('/notifications');

    await expect(page.getByText('Transfer confirmed').first()).toBeVisible();
    await page.getByRole('button', { name: /mark read/i }).click();

    await expect(page.getByText('Notification marked as read.')).toBeVisible();
    await expect(page.getByRole('button', { name: /mark read/i })).toHaveCount(0);
  });

  test('settings exposes network transparency and appearance controls without secret inputs', async ({
    page,
  }) => {
    await mockAuthenticated(page);
    await page.goto('/settings');

    await expect(
      page.getByRole('heading', { name: 'Account, wallets, network, and preferences' }),
    ).toBeVisible();
    await expect(page.getByText('Stellar Testnet').first()).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Network' })).toBeVisible();

    await page.getByRole('tab', { name: 'Network' }).click();
    await expect(
      page.getByText(/CD3R6DXUF3KS6XHZYW4UKQRHONGR32KUJMSLDCAHJQUIA24OD4PZLYIJ/),
    ).toBeVisible();

    await page.getByRole('tab', { name: 'Appearance' }).click();
    await page.getByRole('button', { name: /Dark/i }).first().click();
    await expect(page.locator('html')).toHaveAttribute('class', /dark/);

    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await page.getByRole('tab', { name: 'Security' }).click();
    await expect(
      page.getByText(/never asks for your secret key or recovery phrase/i),
    ).toBeVisible();
  });

  test('portfolio creation dialog sends data and closes after success', async ({ page }) => {
    await mockAuthenticated(page);
    await page.goto('/portfolio');

    await page
      .getByRole('button', { name: /new portfolio/i })
      .first()
      .click();
    await page.getByLabel(/^Name/).fill('Income Book');
    await page.getByRole('button', { name: 'Create portfolio' }).click();

    await expect(page.getByText('Portfolio created.')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
