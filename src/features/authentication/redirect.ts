export function sanitizeNextPath(
  value: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!value) {
    return fallback;
  }
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  if (trimmed.includes('://') || trimmed.includes('\n') || trimmed.includes('\r')) {
    return fallback;
  }
  if (trimmed.startsWith('/connect-wallet') || trimmed.startsWith('/verify')) {
    return fallback;
  }
  return trimmed;
}
