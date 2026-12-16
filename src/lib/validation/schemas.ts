import { z } from 'zod';
import { isValidDecimalString, isPositiveDecimal } from '@/lib/formatting/amount';

export const STELLAR_ADDRESS_REGEX = /^G[A-Z2-7]{55}$/;
export const STELLAR_CONTRACT_ID_REGEX = /^C[A-Z2-7]{55}$/;
export const STELLAR_TX_HASH_REGEX = /^[a-f0-9]{64}$/i;
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ASSET_SYMBOL_REGEX = /^[A-Za-z0-9]{1,12}$/;
export const AMOUNT_PATTERN = /^(?:0|[1-9]\d{0,17})(?:\.\d{1,10})?$/;

export function isStellarPublicKey(value: string): boolean {
  return STELLAR_ADDRESS_REGEX.test(value.trim());
}

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export const stellarPublicKeySchema = z
  .string()
  .trim()
  .min(1, 'Enter a Stellar address.')
  .regex(STELLAR_ADDRESS_REGEX, 'Enter a valid Stellar public key (starts with G).');

export const optionalStellarPublicKeySchema = z
  .string()
  .trim()
  .refine((value) => value === '' || STELLAR_ADDRESS_REGEX.test(value), {
    message: 'Enter a valid Stellar public key (starts with G).',
  });

export const positiveAmountSchema = z
  .string()
  .trim()
  .min(1, 'Enter an amount.')
  .regex(AMOUNT_PATTERN, 'Enter a positive number with up to 10 decimal places.')
  .refine(isPositiveDecimal, 'Amount must be greater than zero.');

export function amountSchemaForDecimals(decimals: number) {
  const safeDecimals = Math.max(0, Math.min(decimals, 18));
  const pattern =
    safeDecimals === 0
      ? /^(?:0|[1-9]\d{0,17})$/
      : new RegExp(`^(?:0|[1-9]\\d{0,17})(?:\\.\\d{1,${safeDecimals}})?$`);
  return z
    .string()
    .trim()
    .min(1, 'Enter an amount.')
    .regex(
      pattern,
      safeDecimals === 0
        ? 'Enter a whole number amount.'
        : `Enter a positive number with up to ${safeDecimals} decimal places.`,
    )
    .refine(isPositiveDecimal, 'Amount must be greater than zero.');
}

export const portfolioFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a portfolio name.')
    .max(100, 'Keep the name under 100 characters.'),
  description: z.string().trim().max(500, 'Keep the description under 500 characters.'),
  baseCurrency: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{3}$/, 'Use a 3-letter currency code such as USD.')
    .transform((value) => value.toUpperCase()),
});

export type PortfolioFormValues = z.input<typeof portfolioFormSchema>;
export type PortfolioFormOutput = z.output<typeof portfolioFormSchema>;

export const vaultRecordFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a vault name.')
    .max(100, 'Keep the name under 100 characters.'),
  description: z.string().trim().max(500, 'Keep the description under 500 characters.'),
  portfolioId: z
    .string()
    .trim()
    .refine((value) => value === '' || UUID_REGEX.test(value), 'Select a valid portfolio.'),
  strategyId: z
    .string()
    .trim()
    .refine((value) => value === '' || UUID_REGEX.test(value), 'Select a valid strategy.'),
  status: z.enum(['ACTIVE', 'PAUSED', 'CLOSED']),
});

export type VaultRecordFormValues = z.input<typeof vaultRecordFormSchema>;
export type VaultRecordFormOutput = z.output<typeof vaultRecordFormSchema>;

export const transactionFormSchema = z.object({
  type: z.enum(['DEPOSIT', 'WITHDRAWAL', 'TRANSFER', 'TRADE', 'YIELD_CLAIM', 'FEE', 'OTHER']),
  amount: positiveAmountSchema,
  assetSymbol: z
    .string()
    .trim()
    .min(1, 'Enter an asset symbol.')
    .regex(ASSET_SYMBOL_REGEX, 'Use 1–12 letters or numbers, for example XLM.'),
  destinationAccount: optionalStellarPublicKeySchema,
  memo: z.string().trim().max(256, 'Keep the memo under 256 characters.'),
});

export type TransactionFormValues = z.input<typeof transactionFormSchema>;
export type TransactionFormOutput = z.output<typeof transactionFormSchema>;

export const classicPaymentFormSchema = z.object({
  destination: stellarPublicKeySchema,
  amount: positiveAmountSchema,
  memo: z
    .string()
    .trim()
    .max(28, 'Stellar text memos can be up to 28 characters.')
    .optional()
    .default(''),
});

export type ClassicPaymentFormValues = z.input<typeof classicPaymentFormSchema>;

export const minSharesSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === '' || (isValidDecimalString(value) && /^\d+(?:\.\d+)?$/.test(value)),
    {
      message: 'Enter a valid minimum shares value or leave blank for no slippage protection.',
    },
  );

export const depositFormSchema = (decimals: number) =>
  z.object({
    amount: amountSchemaForDecimals(decimals),
    minShares: minSharesSchema,
  });

export const withdrawFormSchema = (decimals: number) =>
  z.object({
    shares: amountSchemaForDecimals(decimals),
    minAssets: minSharesSchema,
  });

export const displayNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Enter a display name.')
    .max(100, 'Keep the display name under 100 characters.'),
});
