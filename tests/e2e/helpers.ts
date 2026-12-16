import type { Page } from '@playwright/test';
import type {
  AnalyticsOverview,
  Asset,
  NotificationRecord,
  Portfolio,
  SessionResponse,
  TransactionRecord,
  VaultRecord,
  Wallet,
} from '../../src/types/api';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:3001';

export async function setSessionCookie(page: Page): Promise<void> {
  await page.context().addCookies([
    {
      name: 'rw_session',
      value: 'e2e-session-token',
      url: BASE_URL,
    },
  ]);
}

export const TEST_ADDRESS = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

export const authenticatedSession: SessionResponse = {
  authenticated: true,
  user: {
    id: 'user-1',
    email: null,
    displayName: 'Ada Lovelace',
    role: 'USER',
    status: 'ACTIVE',
  },
  wallet: null,
};

export const authenticatedWallet: Wallet = {
  id: 'wallet-1',
  userId: 'user-1',
  address: TEST_ADDRESS,
  label: 'Primary',
  verified: true,
  verifiedAt: '2026-12-01T00:00:00Z',
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
};

export const overview: AnalyticsOverview = {
  generatedAt: '2026-12-16T10:00:00Z',
  scope: 'USER',
  lifecycle: {
    deposits: { total: 1, byStatus: { PENDING: 1 } },
    withdrawals: { total: 0, byStatus: {} },
    transactions: { total: 1, byStatus: { PENDING: 1 }, byType: { TRANSFER: 1 } },
  },
  confirmedNetUnits: [
    {
      assetId: 'asset-xlm',
      symbol: 'XLM',
      name: 'Stellar Lumens',
      assetType: 'NATIVE',
      network: 'testnet',
      decimals: 7,
      confirmedDeposits: '50',
      confirmedWithdrawals: '10',
      netUnits: '40',
    },
  ],
  limitations: ['No market prices or fiat valuation is available.'],
};

export const portfolios: Portfolio[] = [
  {
    id: 'portfolio-1',
    userId: 'user-1',
    name: 'Core Book',
    description: null,
    baseCurrency: 'USD',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

export const transactions: TransactionRecord[] = [
  {
    id: 'tx-1',
    userId: 'user-1',
    walletId: null,
    type: 'TRANSFER',
    status: 'PENDING',
    amount: '5',
    assetSymbol: 'XLM',
    stellarTxHash: null,
    sourceAccount: null,
    destinationAccount: null,
    memo: null,
    metadata: null,
    riskDecision: null,
    authorizedAt: null,
    submittedAt: null,
    reconciledAt: null,
    failureReason: null,
    createdAt: '2026-12-16T09:00:00Z',
    updatedAt: '2026-12-16T09:00:00Z',
  },
];

export const vaultRecords: VaultRecord[] = [];
export const assets: Asset[] = [];

export const notifications: NotificationRecord[] = [
  {
    id: 'notification-1',
    userId: 'user-1',
    type: 'TRANSACTION_CONFIRMED',
    title: 'Transfer confirmed',
    body: 'Your transfer was confirmed on-chain.',
    status: 'SENT',
    metadata: null,
    dedupeKey: null,
    deliveryAttempts: 1,
    deliveredAt: '2026-12-16T10:00:00Z',
    lastDeliveryError: null,
    readAt: null,
    createdAt: '2026-12-16T10:00:00Z',
    updatedAt: '2026-12-16T10:00:00Z',
  },
];

export const wallets: Wallet[] = [authenticatedWallet];

export function ok(data: unknown): { status: number; contentType: string; body: string } {
  return {
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({ success: true, data }),
  };
}

export function apiError(
  status: number,
  message: string,
): { status: number; contentType: string; body: string } {
  return {
    status,
    contentType: 'application/json',
    body: JSON.stringify({ success: false, error: 'Request failed', message }),
  };
}

export async function mockUnauthenticated(page: Page): Promise<void> {
  await page.route('**/api/session', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ authenticated: false, user: null, wallet: null }),
    }),
  );
  await page.route('**/api/proxy/**', (route) =>
    route.fulfill(apiError(401, 'Authentication required.')),
  );
}

export async function mockAuthenticated(
  page: Page,
  options: {
    session?: SessionResponse;
    notificationsList?: NotificationRecord[];
    failOverview?: boolean;
  } = {},
): Promise<void> {
  const session = options.session ?? authenticatedSession;
  let notificationList = (options.notificationsList ?? notifications).map((item) => ({
    ...item,
  }));

  await setSessionCookie(page);

  await page.route('**/api/session', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(session),
    }),
  );

  await page.route('**/api/proxy/**', async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace(/^\/api\/proxy/, '');
    const method = route.request().method();

    if (method === 'GET' && path === '/analytics/overview') {
      if (options.failOverview) {
        await route.fulfill(apiError(500, 'Analytics service unavailable.'));
        return;
      }
      await route.fulfill(ok(overview));
      return;
    }
    if (method === 'GET' && path === '/portfolios') return route.fulfill(ok(portfolios));
    if (method === 'GET' && path === '/vaults') return route.fulfill(ok(vaultRecords));
    if (method === 'GET' && path === '/transactions') return route.fulfill(ok(transactions));
    if (method === 'GET' && path === '/assets') return route.fulfill(ok(assets));
    if (method === 'GET' && path === '/strategies') return route.fulfill(ok([]));
    if (method === 'GET' && path === '/notifications') return route.fulfill(ok(notificationList));
    if (method === 'GET' && path === '/wallets') return route.fulfill(ok(wallets));
    if (method === 'GET' && path.startsWith('/users/me')) {
      return route.fulfill(ok(session.user));
    }
    if (method === 'POST' && /^\/notifications\/[^/]+\/read$/.test(path)) {
      const id = path.split('/')[2];
      const updated = notificationList.find((item) => item.id === id);
      const next = updated
        ? { ...updated, status: 'READ' as const, readAt: '2026-12-16T11:00:00Z' }
        : null;
      if (!next) return route.fulfill(apiError(409, 'Notification is not in SENT state.'));
      notificationList = notificationList.map((item) => (item.id === id ? next : item));
      return route.fulfill(ok(next));
    }
    if (method === 'POST' && path === '/portfolios') {
      const body = route.request().postDataJSON() as { name?: string; baseCurrency?: string };
      return route.fulfill(
        ok({
          ...portfolios[0],
          id: 'portfolio-2',
          name: body.name ?? 'New portfolio',
          baseCurrency: body.baseCurrency ?? 'USD',
        }),
      );
    }
    await route.fulfill(apiError(404, `No mock registered for ${method} ${path}.`));
  });

  // Avoid external RPC calls hanging tests when an authenticated session includes a wallet.
  await page.route('https://soroban-testnet.stellar.org/**', (route) => route.abort());
  await page.route('https://horizon-testnet.stellar.org/**', (route) => route.abort());
}
