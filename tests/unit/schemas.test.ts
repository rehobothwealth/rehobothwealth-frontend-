import { describe, expect, it } from 'vitest';
import {
  classicPaymentFormSchema,
  depositFormSchema,
  positiveAmountSchema,
  stellarPublicKeySchema,
  transactionFormSchema,
  withdrawFormSchema,
} from '@/lib/validation/schemas';

const VALID_ADDRESS = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';

describe('validation schemas', () => {
  it('accepts valid Stellar public keys and rejects secret keys or malformed values', () => {
    expect(stellarPublicKeySchema.safeParse(VALID_ADDRESS).success).toBe(true);
    expect(
      stellarPublicKeySchema.safeParse('SAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')
        .success,
    ).toBe(false);
    expect(stellarPublicKeySchema.safeParse('not-an-address').success).toBe(false);
  });

  it('requires positive amounts with at most 10 decimals', () => {
    expect(positiveAmountSchema.safeParse('10.25').success).toBe(true);
    expect(positiveAmountSchema.safeParse('0').success).toBe(false);
    expect(positiveAmountSchema.safeParse('-1').success).toBe(false);
    expect(positiveAmountSchema.safeParse('1.12345678901').success).toBe(false);
  });

  it('enforces token decimals for deposit and withdrawal forms', () => {
    const deposit = depositFormSchema(7);
    expect(deposit.safeParse({ amount: '1.1234567', minShares: '' }).success).toBe(true);
    expect(deposit.safeParse({ amount: '1.12345678', minShares: '' }).success).toBe(false);

    const withdraw = withdrawFormSchema(6);
    expect(withdraw.safeParse({ shares: '2.5', minAssets: '0.5' }).success).toBe(true);
    expect(withdraw.safeParse({ shares: '2.1234567', minAssets: '' }).success).toBe(false);
  });

  it('validates transaction intent fields including memo length', () => {
    const valid = transactionFormSchema.safeParse({
      type: 'TRANSFER',
      amount: '5',
      assetSymbol: 'XLM',
      destinationAccount: VALID_ADDRESS,
      memo: 'rent',
    });
    expect(valid.success).toBe(true);

    const tooLongMemo = transactionFormSchema.safeParse({
      type: 'TRANSFER',
      amount: '5',
      assetSymbol: 'XLM',
      destinationAccount: VALID_ADDRESS,
      memo: 'x'.repeat(257),
    });
    expect(tooLongMemo.success).toBe(false);
  });

  it('limits classic payment memos to 28 characters used by Stellar text memos', () => {
    expect(
      classicPaymentFormSchema.safeParse({
        destination: VALID_ADDRESS,
        amount: '1',
        memo: 'a'.repeat(28),
      }).success,
    ).toBe(true);
    expect(
      classicPaymentFormSchema.safeParse({
        destination: VALID_ADDRESS,
        amount: '1',
        memo: 'a'.repeat(29),
      }).success,
    ).toBe(false);
  });
});
