import type { AnalyticsOverview } from '@/types/api';

export interface ActivitySeriesPoint {
  symbol: string;
  deposits: number;
  withdrawals: number;
}

export interface NetUnitSeriesPoint {
  symbol: string;
  netUnits: number;
}

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function buildConfirmedActivitySeries(
  overview: AnalyticsOverview | null | undefined,
): ActivitySeriesPoint[] {
  if (!overview) {
    return [];
  }
  return overview.confirmedNetUnits.map((row) => ({
    symbol: row.symbol,
    deposits: toNumber(row.confirmedDeposits),
    withdrawals: toNumber(row.confirmedWithdrawals),
  }));
}

export function buildNetUnitCompositionSeries(
  overview: AnalyticsOverview | null | undefined,
): NetUnitSeriesPoint[] {
  if (!overview) {
    return [];
  }
  return overview.confirmedNetUnits
    .map((row) => ({
      symbol: row.symbol,
      netUnits: Math.max(0, toNumber(row.netUnits)),
    }))
    .filter((row) => row.netUnits > 0);
}

export function hasConfirmedActivity(data: ActivitySeriesPoint[]): boolean {
  return data.some((row) => row.deposits > 0 || row.withdrawals > 0);
}

export function sumPositiveNetUnits(data: NetUnitSeriesPoint[]): number {
  return data.reduce((sum, row) => sum + row.netUnits, 0);
}
