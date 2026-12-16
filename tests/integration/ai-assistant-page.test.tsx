import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AnalyticsOverview,
  Asset,
  Portfolio,
  TransactionRecord,
  VaultRecord,
} from '@/types/api';

const apiMocks = vi.hoisted(() => ({
  overview: vi.fn(),
  portfolios: vi.fn(),
  vaultRecords: vi.fn(),
  transactions: vi.fn(),
  assets: vi.fn(),
}));

vi.mock('@/lib/api/endpoints', () => ({
  analyticsApi: { overview: apiMocks.overview },
  portfoliosApi: { list: apiMocks.portfolios },
  vaultRecordsApi: { list: apiMocks.vaultRecords },
  transactionsApi: { list: apiMocks.transactions },
  assetsApi: { list: apiMocks.assets },
}));

import AiAssistantPage from '@/app/(dashboard)/ai-assistant/page';

const overview: AnalyticsOverview = {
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

const portfolios: Portfolio[] = [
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

const transactions: TransactionRecord[] = [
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

const vaultRecords: VaultRecord[] = [];

const assets: Asset[] = [];

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AiAssistantPage />
    </QueryClientProvider>,
  );
}

describe('AI assistant page', () => {
  beforeEach(() => {
    apiMocks.overview.mockReset().mockResolvedValue(overview);
    apiMocks.portfolios.mockReset().mockResolvedValue(portfolios);
    apiMocks.vaultRecords.mockReset().mockResolvedValue(vaultRecords);
    apiMocks.transactions.mockReset().mockResolvedValue(transactions);
    apiMocks.assets.mockReset().mockResolvedValue(assets);
  });

  it('shows the local-only guardrail notice and answers suggested questions with citations', async () => {
    renderPage();

    expect(
      screen.getByText(
        /Local deterministic assistant — generative AI endpoints are not implemented/,
      ),
    ).toBeInTheDocument();

    const input = await screen.findByLabelText('Ask a question about your data');
    await waitFor(() => expect(input).toBeEnabled());

    await userEvent.click(screen.getByRole('button', { name: 'Explain my portfolio data' }));

    expect(await screen.findByText('Portfolio data explanation')).toBeInTheDocument();
    expect(screen.getByText(/net 40 units/)).toBeInTheDocument();
    expect(screen.getByText(/No total portfolio value in currency/)).toBeInTheDocument();
    expect(screen.getByText(/Data as of/)).toBeInTheDocument();
    expect(screen.getByText(/Analytics overview: GET \/analytics\/overview/)).toBeInTheDocument();
    expect(screen.getAllByText(/cannot sign, submit, approve, or modify/).length).toBeGreaterThan(
      0,
    );
  });

  it('answers typed questions and clearly marks unavailable performance metrics', async () => {
    renderPage();
    const input = await screen.findByLabelText('Ask a question about your data');
    await waitFor(() => expect(input).toBeEnabled());

    await userEvent.type(input, 'What is my APY?{Enter}');

    expect(await screen.findByText('Performance and yield data')).toBeInTheDocument();
    expect(screen.getByText(/No APY, historical return/)).toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('renders recommendation cards with required authorization and impact fields', async () => {
    renderPage();
    const input = await screen.findByLabelText('Ask a question about your data');
    await waitFor(() => expect(input).toBeEnabled());

    await userEvent.click(screen.getByRole('button', { name: 'What are my next steps?' }));

    expect(await screen.findByText('Review pending transaction intents')).toBeInTheDocument();
    expect(screen.getAllByText('Requires approval').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Required authorization').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/No monetary impact can be estimated/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Data timestamp').length).toBeGreaterThan(0);
  });

  it('clears conversation history', async () => {
    renderPage();
    const input = await screen.findByLabelText('Ask a question about your data');
    await waitFor(() => expect(input).toBeEnabled());

    await userEvent.click(screen.getByRole('button', { name: 'Explain my portfolio data' }));
    expect(await screen.findByText('Portfolio data explanation')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Clear conversation' }));
    await waitFor(() => {
      expect(screen.queryByText('Portfolio data explanation')).not.toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem('rw-ai-session-history')).toBeNull();
  });
});
