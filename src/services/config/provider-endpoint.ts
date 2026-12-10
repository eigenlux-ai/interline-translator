/** Require HTTPS except for loopback and local endpoints used by self-hosted engines. */
export function isSafeBaseURL(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol === 'https:') return true;
  if (url.protocol !== 'http:') return false;
  // URL retains the brackets for IPv6. The whole 127.0.0.0/8 range is loopback.
  const host = url.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '[::1]' ||
    (/^127\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/.test(host) &&
      host.split('.').every((octet) => Number(octet) <= 255)) ||
    host.endsWith('.local')
  );
}

/** Only an omitted or explicitly cleared address can select the provider default. */
export function resolveProviderBaseURL(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !isSafeBaseURL(value)) throw new Error('Invalid provider base URL');
  return value.trim();
}
