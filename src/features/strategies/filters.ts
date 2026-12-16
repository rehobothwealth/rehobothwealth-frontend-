import type { Strategy } from '@/types/api';

export const ALL_STRATEGY_FILTER = 'all';

export interface StrategyFilters {
  search: string;
  status: string;
  category: string;
}

export function collectStrategyCategories(strategies: Strategy[]): string[] {
  const values = new Set<string>();
  for (const strategy of strategies) {
    if (strategy.category) {
      values.add(strategy.category);
    }
  }
  return Array.from(values).sort((a, b) => a.localeCompare(b));
}

export function filterStrategies(strategies: Strategy[], filters: StrategyFilters): Strategy[] {
  const query = filters.search.trim().toLowerCase();
  return strategies.filter((strategy) => {
    if (filters.status !== ALL_STRATEGY_FILTER && strategy.status !== filters.status) {
      return false;
    }
    if (filters.category !== ALL_STRATEGY_FILTER && strategy.category !== filters.category) {
      return false;
    }
    if (!query) {
      return true;
    }
    return [strategy.name, strategy.slug, strategy.description ?? '', strategy.category ?? '']
      .join(' ')
      .toLowerCase()
      .includes(query);
  });
}

export function hasStrategyFilters(filters: StrategyFilters): boolean {
  return (
    filters.search.trim() !== '' ||
    filters.status !== ALL_STRATEGY_FILTER ||
    filters.category !== ALL_STRATEGY_FILTER
  );
}
