import { describe, expect, it } from 'vitest';
import {
  ALL_STRATEGY_FILTER,
  collectStrategyCategories,
  filterStrategies,
  hasStrategyFilters,
} from '@/features/strategies/filters';
import type { Strategy } from '@/types/api';

const baseStrategy: Strategy = {
  id: 'strategy-1',
  name: 'Treasury Ladder',
  slug: 'treasury-ladder',
  description: 'Short duration ladder',
  category: 'Fixed Income',
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const strategies: Strategy[] = [
  baseStrategy,
  {
    ...baseStrategy,
    id: 'strategy-2',
    name: 'Stable Pool',
    slug: 'stable-pool',
    description: null,
    category: 'Liquidity',
    status: 'PAUSED',
  },
  {
    ...baseStrategy,
    id: 'strategy-3',
    name: 'Draft Idea',
    slug: 'draft-idea',
    category: null,
    status: 'DRAFT',
  },
];

const noFilters = {
  search: '',
  status: ALL_STRATEGY_FILTER,
  category: ALL_STRATEGY_FILTER,
};

describe('strategy catalog filters', () => {
  it('collects non-empty categories sorted alphabetically', () => {
    expect(collectStrategyCategories(strategies)).toEqual(['Fixed Income', 'Liquidity']);
  });

  it('filters by status, category, and text search', () => {
    expect(filterStrategies(strategies, { ...noFilters, status: 'PAUSED' })[0]?.name).toBe(
      'Stable Pool',
    );
    expect(filterStrategies(strategies, { ...noFilters, category: 'Fixed Income' })[0]?.name).toBe(
      'Treasury Ladder',
    );
    expect(filterStrategies(strategies, { ...noFilters, search: 'draft' })[0]?.name).toBe(
      'Draft Idea',
    );
    expect(
      filterStrategies(strategies, { ...noFilters, search: 'liquidity', status: 'ACTIVE' }),
    ).toHaveLength(0);
  });

  it('detects whether any filter is active', () => {
    expect(hasStrategyFilters(noFilters)).toBe(false);
    expect(hasStrategyFilters({ ...noFilters, category: 'Liquidity' })).toBe(true);
  });
});
