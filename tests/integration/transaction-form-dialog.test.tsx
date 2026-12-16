import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Asset, TransactionRecord, Wallet } from '@/types/api';

const apiMocks = vi.hoisted(() => ({
  create: vi.fn(),
}));

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/lib/api/endpoints', () => ({
  transactionsApi: {
    create: apiMocks.create,
  },
}));

vi.mock('sonner', () => ({ toast: toastMocks }));

import { TransactionFormDialog } from '@/features/transactions/components/transaction-form-dialog';

const VALID_ADDRESS = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

const assets: Asset[] = [
  {
    id: 'asset-1',
    symbol: 'XLM',
    name: 'Stellar Lumens',
    assetType: 'NATIVE',
    issuer: null,
    contractAddress: null,
    network: 'testnet',
    decimals: 7,
    isActive: true,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

const wallets: Wallet[] = [
  {
    id: 'wallet-1',
    userId: 'user-1',
    address: VALID_ADDRESS,
    label: 'Primary',
    verified: true,
    verifiedAt: '2026-12-01T00:00:00Z',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
];

const createdTransaction: TransactionRecord = {
  id: 'tx-1',
  userId: 'user-1',
  walletId: null,
  type: 'TRANSFER',
  status: 'PENDING',
  amount: '10',
  assetSymbol: 'XLM',
  stellarTxHash: null,
  sourceAccount: null,
  destinationAccount: VALID_ADDRESS,
  memo: 'note',
  metadata: null,
  riskDecision: null,
  authorizedAt: null,
  submittedAt: null,
  reconciledAt: null,
  failureReason: null,
  createdAt: '2026-12-16T10:00:00Z',
  updatedAt: '2026-12-16T10:00:00Z',
};

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const onOpenChange = vi.fn();
  const onCreated = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <TransactionFormDialog
        open
        onOpenChange={onOpenChange}
        assets={assets}
        wallets={wallets}
        onCreated={onCreated}
      />
    </QueryClientProvider>,
  );
  return { onOpenChange, onCreated };
}

describe('TransactionFormDialog', () => {
  beforeEach(() => {
    apiMocks.create.mockReset();
    toastMocks.success.mockReset();
    toastMocks.error.mockReset();
  });

  it('requires a destination address for transfer intents', async () => {
    const { onOpenChange } = renderDialog();

    await userEvent.type(screen.getByLabelText(/^Asset symbol/), 'xlm');
    await userEvent.type(screen.getByLabelText(/^Amount/), '10');
    await userEvent.click(screen.getByRole('button', { name: 'Create pending intent' }));

    expect(
      await screen.findByText('Enter the destination Stellar address for a transfer.'),
    ).toBeInTheDocument();
    expect(apiMocks.create).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('creates a pending intent with normalized symbol and optional fields', async () => {
    apiMocks.create.mockResolvedValue(createdTransaction);
    const { onOpenChange, onCreated } = renderDialog();

    await userEvent.type(screen.getByLabelText(/^Asset symbol/), 'xlm');
    await userEvent.type(screen.getByLabelText(/^Amount/), '10');
    await userEvent.type(screen.getByLabelText(/^Destination Stellar address/), VALID_ADDRESS);
    await userEvent.type(screen.getByLabelText(/^Memo/), ' note ');
    await userEvent.click(screen.getByRole('button', { name: 'Create pending intent' }));

    await waitFor(() => {
      expect(apiMocks.create).toHaveBeenCalledWith({
        type: 'TRANSFER',
        amount: '10',
        assetSymbol: 'XLM',
        destinationAccount: VALID_ADDRESS,
        memo: 'note',
      });
    });
    expect(toastMocks.success).toHaveBeenCalledWith(
      'Transaction intent created with status PENDING.',
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onCreated).toHaveBeenCalledWith(createdTransaction);
  });

  it('keeps the form open and shows an error when creation fails', async () => {
    apiMocks.create.mockRejectedValue(new Error('Risk engine is unavailable.'));
    const { onOpenChange, onCreated } = renderDialog();

    await userEvent.type(screen.getByLabelText(/^Asset symbol/), 'XLM');
    await userEvent.type(screen.getByLabelText(/^Amount/), '5');
    await userEvent.type(screen.getByLabelText(/^Destination Stellar address/), VALID_ADDRESS);
    await userEvent.click(screen.getByRole('button', { name: 'Create pending intent' }));

    expect(await screen.findByText('Risk engine is unavailable.')).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
  });
});
