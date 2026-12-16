import { baseUnitsToDecimalString, formatAmount } from '@/lib/formatting/amount';

export function formatTokenUnits(
  value: bigint,
  decimals: number,
  options: { maxFractionDigits?: number; minFractionDigits?: number; symbol?: string } = {},
): string {
  const safeDecimals = Math.max(0, Math.min(18, Math.trunc(decimals)));
  const decimal = baseUnitsToDecimalString(value, safeDecimals);
  const formatted = formatAmount(decimal, {
    maxFractionDigits: options.maxFractionDigits ?? Math.min(safeDecimals, 7),
    minFractionDigits: options.minFractionDigits ?? 0,
  });
  return options.symbol ? `${formatted} ${options.symbol}` : formatted;
}

export function formatSignedTokenUnits(
  value: bigint,
  decimals: number,
  options: { symbol?: string } = {},
): string {
  const safeDecimals = Math.max(0, Math.min(18, Math.trunc(decimals)));
  const decimal = baseUnitsToDecimalString(value, safeDecimals);
  const negative = value < 0n;
  const formatted = formatAmount(decimal, {
    maxFractionDigits: Math.min(safeDecimals, 7),
    minFractionDigits: 0,
  });
  const sign = negative ? '-' : '';
  return `${sign}${formatted}${options.symbol ? ` ${options.symbol}` : ''}`;
}

export function formatBps(bps: number): string {
  if (!Number.isFinite(bps)) {
    return '—';
  }
  return `${(bps / 100).toFixed(2)}%`;
}
