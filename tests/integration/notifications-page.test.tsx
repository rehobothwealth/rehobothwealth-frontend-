import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationRecord } from '@/types/api';

const apiMocks = vi.hoisted(() => ({
  list: vi.fn(),
  markRead: vi.fn(),
}));

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock('@/lib/api/endpoints', () => ({
  notificationsApi: {
    list: apiMocks.list,
    get: vi.fn(),
    markRead: apiMocks.markRead,
  },
}));

vi.mock('sonner', () => ({ toast: toastMocks }));

import NotificationsPage from '@/app/(dashboard)/notifications/page';

function notification(overrides: Partial<NotificationRecord>): NotificationRecord {
  return {
    id: 'n-1',
    userId: 'user-1',
    type: 'TRANSACTION_CONFIRMED',
    title: 'Transaction confirmed',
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
    ...overrides,
  };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <NotificationsPage />
    </QueryClientProvider>,
  );
}

describe('Notifications page', () => {
  beforeEach(() => {
    apiMocks.list.mockReset();
    apiMocks.markRead.mockReset();
    toastMocks.success.mockReset();
    toastMocks.error.mockReset();
    toastMocks.info.mockReset();
  });

  it('marks delivered unread notifications as read and only offers that action for SENT items', async () => {
    let current = [
      notification({ id: 'n-1', status: 'SENT', title: 'Unread confirmation' }),
      notification({
        id: 'n-2',
        status: 'PENDING',
        title: 'Queued notice',
        deliveredAt: null,
        type: 'DEPOSIT_RECEIVED',
      }),
      notification({
        id: 'n-3',
        status: 'FAILED',
        title: 'Failed notice',
        type: 'WITHDRAWAL_FAILED',
        lastDeliveryError: 'SMTP timeout',
      }),
    ];
    apiMocks.list.mockImplementation(() => Promise.resolve(current));
    apiMocks.markRead.mockImplementation((id: string) => {
      current = current.map((item) =>
        item.id === id
          ? { ...item, status: 'READ' as const, readAt: '2026-12-16T11:00:00Z' }
          : item,
      );
      return Promise.resolve(current.find((item) => item.id === id));
    });

    renderPage();

    expect(await screen.findByText('Unread confirmation')).toBeInTheDocument();
    expect(screen.getByText('Queued notice')).toBeInTheDocument();
    expect(screen.getByText('Failed notice')).toBeInTheDocument();
    expect(screen.getByText(/SMTP timeout/)).toBeInTheDocument();

    const markButtons = screen.getAllByRole('button', { name: /mark read/i });
    expect(markButtons).toHaveLength(1);

    await userEvent.click(markButtons[0]!);

    await waitFor(() => {
      expect(apiMocks.markRead).toHaveBeenCalledWith('n-1');
    });
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /mark read/i })).not.toBeInTheDocument();
    });
    expect(toastMocks.success).toHaveBeenCalledWith('Notification marked as read.');
  });

  it('reports a conflict when a notification can no longer be marked read', async () => {
    apiMocks.list.mockResolvedValue([
      notification({ id: 'n-1', status: 'SENT', title: 'Unread confirmation' }),
    ]);
    apiMocks.markRead.mockRejectedValue(
      new (await import('@/lib/api/client')).ApiClientError({
        status: 409,
        message: 'Notification is not in SENT state',
      }),
    );

    renderPage();
    await screen.findByText('Unread confirmation');
    await userEvent.click(screen.getByRole('button', { name: /mark read/i }));

    await waitFor(() => {
      expect(toastMocks.error).toHaveBeenCalledWith(
        expect.stringContaining('Only delivered, unread notifications can be marked as read'),
      );
    });
  });

  it('shows a retryable error state when loading notifications fails', async () => {
    apiMocks.list
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce([notification({ id: 'n-9', title: 'Recovered notice' })]);

    renderPage();

    expect(await screen.findByText('Could not load notifications')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /try again|retry/i }));

    expect(await screen.findByText('Recovered notice')).toBeInTheDocument();
    expect(apiMocks.list).toHaveBeenCalledTimes(2);
  });

  it('shows an honest empty state when there are no notifications', async () => {
    apiMocks.list.mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('No notifications yet')).toBeInTheDocument();
  });
});
