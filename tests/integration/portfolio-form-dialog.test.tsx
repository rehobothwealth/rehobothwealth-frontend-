import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Portfolio } from '@/types/api';

const apiMocks = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
}));

const toastMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock('@/lib/api/endpoints', () => ({
  portfoliosApi: {
    create: apiMocks.create,
    update: apiMocks.update,
    list: vi.fn(),
    get: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('sonner', () => ({ toast: toastMocks }));

import { PortfolioFormDialog } from '@/features/portfolio/components/portfolio-form-dialog';

const savedPortfolio: Portfolio = {
  id: 'portfolio-1',
  userId: 'user-1',
  name: 'Core Book',
  description: 'Long-term holdings',
  baseCurrency: 'USD',
  createdAt: '2026-12-16T10:00:00Z',
  updatedAt: '2026-12-16T10:00:00Z',
};

function renderDialog(props: Partial<React.ComponentProps<typeof PortfolioFormDialog>> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const onOpenChange = vi.fn();
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <PortfolioFormDialog open onOpenChange={onOpenChange} onSaved={onSaved} {...props} />
    </QueryClientProvider>,
  );
  return { onOpenChange, onSaved };
}

describe('PortfolioFormDialog', () => {
  beforeEach(() => {
    apiMocks.create.mockReset();
    apiMocks.update.mockReset();
    toastMocks.success.mockReset();
    toastMocks.error.mockReset();
  });

  it('creates a portfolio, closes the dialog, and reports success', async () => {
    apiMocks.create.mockResolvedValue(savedPortfolio);
    const { onOpenChange, onSaved } = renderDialog();

    await userEvent.type(screen.getByLabelText(/^Name/), 'Core Book');
    await userEvent.type(screen.getByLabelText(/^Description/), 'Long-term holdings');
    await userEvent.click(screen.getByRole('button', { name: 'Create portfolio' }));

    await waitFor(() => {
      expect(apiMocks.create).toHaveBeenCalledWith({
        name: 'Core Book',
        description: 'Long-term holdings',
        baseCurrency: 'USD',
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSaved).toHaveBeenCalledWith(savedPortfolio);
    expect(toastMocks.success).toHaveBeenCalledWith('Portfolio created.');
  });

  it('shows validation errors and does not submit invalid input', async () => {
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Create portfolio' }));

    expect(await screen.findByText('Enter a portfolio name.')).toBeInTheDocument();
    expect(apiMocks.create).not.toHaveBeenCalled();
  });

  it('keeps the dialog open and surfaces backend errors', async () => {
    apiMocks.create.mockRejectedValue(new Error('A portfolio with this name already exists.'));
    const { onOpenChange, onSaved } = renderDialog();

    await userEvent.type(screen.getByLabelText(/^Name/), 'Core Book');
    await userEvent.click(screen.getByRole('button', { name: 'Create portfolio' }));

    expect(
      await screen.findByText('A portfolio with this name already exists.'),
    ).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('updates an existing portfolio', async () => {
    apiMocks.update.mockResolvedValue({ ...savedPortfolio, name: 'Core Income' });
    const { onOpenChange } = renderDialog({ portfolio: savedPortfolio });

    const nameInput = screen.getByLabelText(/^Name/);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Core Income');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(apiMocks.update).toHaveBeenCalledWith('portfolio-1', {
        name: 'Core Income',
        description: 'Long-term holdings',
        baseCurrency: 'USD',
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(toastMocks.success).toHaveBeenCalledWith('Portfolio updated.');
  });
});
