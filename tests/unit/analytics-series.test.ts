import { describe, expect, it } from 'vitest';
import {
  buildConfirmedActivitySeries,
  buildNetUnitCompositionSeries,
  hasConfirmedActivity,
  sumPositiveNetUnits,
} from '@/features/analytics/series';
import type { AnalyticsOverview } from '@/types/api';

const overview = {
  generatedAt: '2026-01-01T00:00:00.000Z',
  confirmedNetUnits: [
    {
      symbol: 'XLM',
      name: 'Stellar Lumens',
      confirmedDeposits: '10',
      confirmedWithdrawals: '2.5',
      netUnits: '7.5',
      decimals: 7,
    },
    {
      symbol: 'USDC',
      name: 'USD Coin',
      confirmedDeposits: '0',
      confirmedWithdrawals: '5',
      netUnits: '-5',
      decimals: 7,
    },
  ],
} as unknown as AnalyticsOverview;

describe('analytics series helpers', () => {
  it('builds confirmed activity series and detects positive activity', () => {
    const series = buildConfirmedActivitySeries(overview);
    expect(series).toEqual([
      { symbol: 'XLM', deposits: 10, withdrawals: 2.5 },
      { symbol: 'USDC', deposits: 0, withdrawals: 5 },
    ]);
    expect(hasConfirmedActivity(series)).toBe(true);
    expect(hasConfirmedActivity([])).toBe(false);
    expect(buildConfirmedActivitySeries(null)).toEqual([]);
  });

  it('keeps only positive net-unit composition rows', () => {
    const series = buildNetUnitCompositionSeries(overview);
    expect(series).toEqual([{ symbol: 'XLM', netUnits: 7.5 }]);
    expect(sumPositiveNetUnits(series)).toBe(7.5);
    expect(buildNetUnitCompositionSeries(undefined)).toEqual([]);
  });
});
