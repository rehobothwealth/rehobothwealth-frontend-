import { describe, expect, it } from 'vitest';
import {
  EMPTY_PORTFOLIO_FORM_VALUES,
  portfolioFormDefaults,
  toPortfolioPayload,
} from '@/features/portfolio/form';
import type { Portfolio } from '@/types/api';

const portfolio: Portfolio = {
  id: 'portfolio-1',
  userId: 'user-1',
  name: 'Core Income',
  description: 'Long-term holdings',
  baseCurrency: 'USD',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('portfolio form helpers', () => {
  it('returns empty defaults when no portfolio is supplied', () => {
    expect(portfolioFormDefaults(null)).toBe(EMPTY_PORTFOLIO_FORM_VALUES);
  });

  it('maps an existing portfolio into form defaults', () => {
    expect(portfolioFormDefaults(portfolio)).toEqual({
      name: 'Core Income',
      description: 'Long-term holdings',
      baseCurrency: 'USD',
    });
    expect(portfolioFormDefaults({ ...portfolio, description: null }).description).toBe('');
  });

  it('omits an empty description from the API payload', () => {
    expect(toPortfolioPayload({ name: 'Core', description: '', baseCurrency: 'USD' })).toEqual({
      name: 'Core',
      description: undefined,
      baseCurrency: 'USD',
    });
  });
});
