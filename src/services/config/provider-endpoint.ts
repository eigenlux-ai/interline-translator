/**
 * An engine address is usable when it is an http(s) URL. Where the engine runs
 * is the user's choice; settings mark an unencrypted remote address instead.
 */
export function isValidBaseURL(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  return url.protocol === 'https:' || url.protocol === 'http:';
}

/**
 * True for a plain-http address whose traffic leaves this machine: the API key
 * and page text cross the network unencrypted. Loopback stays unmarked.
 */
export function isUnencryptedRemoteURL(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:') return false;
  // URL retains the brackets for IPv6. The whole 127.0.0.0/8 range is loopback.
  const host = url.hostname.toLowerCase();
  const loopback =
    host === 'localhost' ||
    host === '[::1]' ||
    (/^127\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})\.(?:0|[1-9]\d{0,2})$/.test(host) &&
      host.split('.').every((octet) => Number(octet) <= 255));
  return !loopback;
}

/** Only an omitted or explicitly cleared address can select the provider default. */
export function resolveProviderBaseURL(value: string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined;
  if (typeof value !== 'string' || !isValidBaseURL(value)) throw new Error('Invalid provider base URL');
  return value.trim();
}
