import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routerMock = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => routerMock,
  usePathname: () => '/dashboard',
}));

const fetchSessionMock = vi.hoisted(() => vi.fn());

vi.mock('@/lib/api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api/client')>();
  return {
    ...actual,
    fetchSession: (...args: unknown[]) => fetchSessionMock(...args),
  };
});

import { UNAUTHENTICATED_SESSION } from '@/features/authentication/use-session';
import { AuthGate } from '@/features/authentication/auth-gate';

function renderGate() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthGate>
        <div>Protected dashboard content</div>
      </AuthGate>
    </QueryClientProvider>,
  );
}

describe('AuthGate protected routes', () => {
  beforeEach(() => {
    routerMock.replace.mockReset();
    fetchSessionMock.mockReset();
  });

  it('redirects unauthenticated visitors to wallet connection with the attempted path', async () => {
    fetchSessionMock.mockResolvedValue(UNAUTHENTICATED_SESSION);
    renderGate();

    await waitFor(() => {
      expect(routerMock.replace).toHaveBeenCalledWith('/connect-wallet?next=%2Fdashboard');
    });
    expect(screen.queryByText('Protected dashboard content')).not.toBeInTheDocument();
  });

  it('renders protected content for an authenticated wallet session', async () => {
    fetchSessionMock.mockResolvedValue({
      authenticated: true,
      user: {
        id: 'user-1',
        email: null,
        displayName: 'Ada',
        role: 'USER',
        status: 'ACTIVE',
      },
      wallet: {
        id: 'wallet-1',
        address: 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',
        label: 'Primary',
        verified: true,
        verifiedAt: '2026-12-01T00:00:00Z',
      },
    });
    renderGate();

    expect(await screen.findByText('Protected dashboard content')).toBeInTheDocument();
    expect(routerMock.replace).not.toHaveBeenCalled();
  });

  it('shows a retryable error state when the session check fails', async () => {
    fetchSessionMock.mockRejectedValue(new Error('BFF unavailable'));
    renderGate();

    expect(await screen.findByText('Session check failed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again|retry/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return home' })).toHaveAttribute('href', '/');
  });
});
