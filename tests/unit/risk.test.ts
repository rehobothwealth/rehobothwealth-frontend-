import { describe, expect, it } from 'vitest';
import { extractRiskDenial } from '@/features/transactions/risk';

describe('extractRiskDenial', () => {
  it('extracts denial reasons and a well-formed risk decision from backend 422 details', () => {
    const denial = extractRiskDenial({
      reasons: ['Daily limit exceeded', 'Asset not allowed'],
      decision: {
        decision: 'DENY',
        allowed: false,
        reasons: ['Daily limit exceeded', 'Asset not allowed'],
        checks: [
          {
            metric: 'daily_notional',
            window: 'DAILY',
            observed: '1500',
            effectiveLimit: '1000',
            passed: false,
            sources: [{ source: 'user_limit' }],
          },
        ],
        evaluatedAt: '2026-12-16T10:00:00Z',
      },
    });
    expect(denial).not.toBeNull();
    expect(denial?.reasons).toEqual(['Daily limit exceeded', 'Asset not allowed']);
    expect(denial?.decision?.decision).toBe('DENY');
    expect(denial?.decision?.checks[0]?.passed).toBe(false);
  });

  it('returns null for unrelated payloads and ignores malformed decisions', () => {
    expect(extractRiskDenial(null)).toBeNull();
    expect(extractRiskDenial('denied')).toBeNull();
    expect(extractRiskDenial({ reasons: [1, 2] })).toBeNull();
    expect(extractRiskDenial({ reasons: ['only reasons'] })?.decision).toBeNull();
    expect(
      extractRiskDenial({
        reasons: ['limit exceeded'],
        decision: { decision: 'DENY', allowed: false, reasons: [], checks: ['bad'] },
      })?.decision,
    ).toBeNull();
  });
});
