import { describe, expect, it } from 'vitest';
import {
  baseUnitsToDecimalString,
  decimalToBaseUnits,
  formatAmount,
  formatSharePrice,
  formatSignedAmount,
} from '@/lib/formatting/amount';

describe('amount formatting helpers', () => {
  it('converts decimal strings to base units without floating point loss', () => {
    expect(decimalToBaseUnits('1.5', 7)).toBe(15_000_000n);
    expect(decimalToBaseUnits('0.0000001', 7)).toBe(1n);
    expect(decimalToBaseUnits('123456789012345678.1234567890', 10)).toBe(
      1_234_567_890_123_456_781_234_567_890n,
    );
  });

  it('rejects values with too many decimals or invalid characters', () => {
    expect(() => decimalToBaseUnits('1.12345678', 7)).toThrow(/Too many decimal places/);
    expect(() => decimalToBaseUnits('1e7', 7)).toThrow(/Invalid decimal value/);
  });

  it('converts base units back to trimmed decimal strings', () => {
    expect(baseUnitsToDecimalString(15_000_000n, 7)).toBe('1.5');
    expect(baseUnitsToDecimalString(-1n, 7)).toBe('-0.0000001');
    expect(baseUnitsToDecimalString(0n, 7)).toBe('0');
  });

  it('formats amounts with grouping and rounding without fabricating missing values', () => {
    expect(formatAmount('1234.56789012', { maxFractionDigits: 4 })).toBe('1,234.5679');
    expect(formatAmount('1234.56789012', { maxFractionDigits: 4, truncate: true })).toBe(
      '1,234.5678',
    );
    expect(formatAmount(null)).toBe('—');
    expect(formatAmount(undefined)).toBe('—');
    expect(formatAmount('')).toBe('—');
    expect(formatAmount('not-a-number')).toBe('not-a-number');
  });

  it('formats signed amounts only when non-zero', () => {
    expect(formatSignedAmount('12.5')).toBe('+12.5');
    expect(formatSignedAmount('-12.5')).toBe('-12.5');
    expect(formatSignedAmount('0')).toBe('0');
  });

  it('returns null share price when the contract reports no established price', () => {
    expect(formatSharePrice(0n, 7, 7)).toBeNull();
    expect(formatSharePrice(1_500_000_000_000n, 7, 7)).toBe('1.5');
  });
});
