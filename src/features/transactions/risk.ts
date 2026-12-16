import { isRecord } from '@/lib/utilities/utils';
import type { RiskDecision } from '@/types/api';

function isRiskLimitSource(
  value: unknown,
): value is RiskDecision['checks'][number]['sources'][number] {
  return isRecord(value) && typeof value.source === 'string';
}

function isRiskCheck(value: unknown): value is RiskDecision['checks'][number] {
  return (
    isRecord(value) &&
    typeof value.metric === 'string' &&
    (value.window === 'PER_ACTION' || value.window === 'DAILY') &&
    typeof value.observed === 'string' &&
    typeof value.effectiveLimit === 'string' &&
    typeof value.passed === 'boolean' &&
    Array.isArray(value.sources) &&
    value.sources.every(isRiskLimitSource)
  );
}

function isRiskDecision(value: unknown): value is RiskDecision {
  return (
    isRecord(value) &&
    (value.decision === 'ALLOW' || value.decision === 'DENY') &&
    typeof value.allowed === 'boolean' &&
    Array.isArray(value.reasons) &&
    value.reasons.every((reason) => typeof reason === 'string') &&
    Array.isArray(value.checks) &&
    value.checks.every(isRiskCheck) &&
    typeof value.evaluatedAt === 'string'
  );
}

export interface ParsedRiskDenial {
  reasons: string[];
  decision: RiskDecision | null;
}

export function extractRiskDenial(details: unknown): ParsedRiskDenial | null {
  if (!isRecord(details)) {
    return null;
  }
  const decision = isRiskDecision(details.decision) ? details.decision : null;
  const rawReasons = details.reasons;
  const reasons = Array.isArray(rawReasons)
    ? rawReasons.filter((reason): reason is string => typeof reason === 'string').filter(Boolean)
    : (decision?.reasons ?? []).filter(Boolean);
  if (!decision && reasons.length === 0) {
    return null;
  }
  return {
    reasons: reasons.length > 0 ? reasons : ['The deterministic risk engine denied this intent.'],
    decision,
  };
}
