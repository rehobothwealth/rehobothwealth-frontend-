const DECIMAL_PATTERN = /^(?:0|[1-9]\d{0,17})(?:\.\d{1,10})?$/;

export function isValidDecimalString(value: string): boolean {
  return DECIMAL_PATTERN.test(value.trim());
}

export function getDecimalPlaces(value: string): number {
  const normalized = value.trim();
  const dot = normalized.indexOf('.');
  return dot === -1 ? 0 : normalized.length - dot - 1;
}

export function decimalToBaseUnits(value: string, decimals: number): bigint {
  const normalized = value.trim();
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
    throw new Error(`Invalid decimal value: "${value}"`);
  }
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) {
    throw new Error(`Invalid decimals: ${decimals}`);
  }
  const [whole = '0', fraction = ''] = normalized.split('.');
  if (getDecimalPlaces(normalized) > decimals) {
    throw new Error(`Too many decimal places for ${decimals} decimals`);
  }
  const padded = fraction.padEnd(decimals, '0');
  return BigInt(`${whole}${padded}`);
}

export function baseUnitsToDecimalString(value: bigint, decimals: number): string {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) {
    throw new Error(`Invalid decimals: ${decimals}`);
  }
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const raw = abs.toString().padStart(decimals + 1, '0');
  const whole = raw.slice(0, raw.length - decimals) || '0';
  const fraction = decimals > 0 ? raw.slice(raw.length - decimals).replace(/0+$/, '') : '';
  return `${negative ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`;
}

export interface FormatAmountOptions {
  maxFractionDigits?: number;
  minFractionDigits?: number;
  truncate?: boolean;
}

/**
 * Formats a decimal amount string without converting to floating point, so very
 * large token amounts and high-precision units are displayed faithfully.
 */
export function formatAmount(
  value: string | number | bigint | null | undefined,
  options: FormatAmountOptions = {},
): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  const raw = typeof value === 'number' ? value.toString() : value.toString().trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(raw);
  if (!match) {
    return raw;
  }
  const [, sign = '', whole = '0', fraction = ''] = match;
  const { maxFractionDigits = 7, minFractionDigits = 0, truncate = false } = options;

  let kept = fraction.slice(0, maxFractionDigits);
  if (
    !truncate &&
    fraction.length > maxFractionDigits &&
    fraction[maxFractionDigits] !== undefined
  ) {
    const shouldRound = Number(fraction[maxFractionDigits]) >= 5;
    if (shouldRound) {
      kept = (BigInt(kept || '0') + 1n).toString().padStart(Math.max(kept.length, 1), '0');
      if (kept.length > maxFractionDigits) {
        const carried = BigInt(whole) + 1n;
        return `${sign}${groupDigits(carried.toString())}${minFractionDigits > 0 ? `.${'0'.repeat(minFractionDigits)}` : ''}`;
      }
    }
  }
  kept = kept.padEnd(minFractionDigits, '0').replace(/0+$/, '');
  if (kept.length < minFractionDigits) {
    kept = kept.padEnd(minFractionDigits, '0');
  }
  const isZero = /^0*$/.test(whole) && /^0*$/.test(kept);
  const formattedWhole = groupDigits(whole.replace(/^0+(?=\d)/, '') || '0');
  const normalizedSign = isZero ? '' : sign;
  return `${normalizedSign}${formattedWhole}${kept ? `.${kept}` : ''}`;
}

function groupDigits(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatSignedAmount(value: string, options?: FormatAmountOptions): string {
  const normalized = value.trim();
  const formatted = formatAmount(normalized, options);
  if (
    normalized.startsWith('-') ||
    normalized === '' ||
    formatted === '—' ||
    /^-?0+(?:\.0+)?$/.test(normalized)
  ) {
    return formatted;
  }
  return `+${formatted}`;
}

export function compareDecimalStrings(a: string, b: string): number {
  const parse = (value: string): [bigint, number] => {
    const [whole = '0', fraction = ''] = value.trim().split('.');
    return [BigInt(whole || '0'), fraction.length];
  };
  const [wholeA, scaleA] = parse(a);
  const [wholeB, scaleB] = parse(b);
  const scale = Math.max(scaleA, scaleB);
  const left =
    wholeA * 10n ** BigInt(scale) + BigInt(a.trim().split('.')[1]?.padEnd(scale, '0') ?? '0');
  const right =
    wholeB * 10n ** BigInt(scale) + BigInt(b.trim().split('.')[1]?.padEnd(scale, '0') ?? '0');
  return left < right ? -1 : left > right ? 1 : 0;
}

export function isPositiveDecimal(value: string): boolean {
  return isValidDecimalString(value) && compareDecimalStrings(value, '0') > 0;
}

export function formatBpsToPercent(bps: number | string | bigint | null | undefined): string {
  if (bps === null || bps === undefined) {
    return '—';
  }
  try {
    const raw = typeof bps === 'number' ? bps.toString() : bps.toString().trim();
    const negative = raw.startsWith('-');
    const unsigned = negative ? raw.slice(1) : raw;
    const [whole = '0', fraction = ''] = unsigned.split('.');
    const rounding = fraction && BigInt((fraction + '00').slice(0, 2)) >= 50n ? 1n : 0n;
    const hundredths = BigInt(whole || '0') + rounding;
    return `${negative ? '-' : ''}${baseUnitsToDecimalString(hundredths, 2)}%`;
  } catch {
    return `${bps} bps`;
  }
}

export function formatSharePrice(
  sharePriceScaled: bigint,
  assetDecimals: number,
  shareDecimals: number,
): string | null {
  if (sharePriceScaled <= 0n) {
    return null;
  }
  const scale = 1_000_000_000_000n;
  const numerator = sharePriceScaled * 10n ** BigInt(Math.max(shareDecimals - assetDecimals, 0));
  const denominator = scale * 10n ** BigInt(Math.max(assetDecimals - shareDecimals, 0));
  const whole = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder === 0n) {
    return whole.toString();
  }
  const precision = 8;
  const scaledFraction = (remainder * 10n ** BigInt(precision)) / denominator;
  const fraction = scaledFraction.toString().padStart(precision, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole.toString();
}
