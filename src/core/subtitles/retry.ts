/** Add bounded jitter without retrying before the server's minimum. */
export function retryDelay(baseMs: number, capMs: number, minimumMs = 0, random = Math.random): number {
  const base = Math.max(0, Math.min(capMs, baseMs));
  const sample = random();
  const fraction = Number.isFinite(sample) ? Math.max(0, Math.min(1, sample)) : 0;
  const floor = Math.min(base, capMs * 0.8);
  const ceiling = Math.min(capMs, base * 1.25);
  return Math.ceil(Math.max(minimumMs, floor) + (ceiling - floor) * fraction);
}

/** Milliseconds a `Retry-After` header asks for (seconds or an HTTP date); 0 when absent or invalid. */
export function retryAfterMs(header: string | null | undefined, now = Date.now()): number {
  const value = header?.trim() ?? '';
  const requested = /^\d+(?:\.\d+)?$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
  return Number.isFinite(requested) ? Math.max(0, requested) : 0;
}
