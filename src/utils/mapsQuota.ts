export function triggerMapsQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function isMapsQuotaError(error: unknown): boolean {
  if (!error) return false;
  const raw =
    typeof error === 'string'
      ? error
      : error instanceof Error
      ? `${error.name} ${error.message}`
      : JSON.stringify(error);
  const upper = raw.toUpperCase();
  return (
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('QUOTAEXCEEDEDERROR') ||
    upper.includes('HTTP 429') ||
    upper.includes('STATUS: 429') ||
    upper.includes('QUOTA EXCEEDED')
  );
}
