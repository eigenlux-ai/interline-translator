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

/**
 * Split a validated base URL into the path base that SDKs append endpoint
 * paths to, and its query parameters, which must ride on every request
 * instead (`?tenant=` on `…/v1` belongs after `/v1/chat/completions`, not
 * inside the path). Drops the fragment. `reserved` names a parameter the
 * caller supplies itself (Gemini's `key`): it is removed from the query.
 */
export function splitBaseURL(raw: string, reserved: string[] = []): { base: string; query: URLSearchParams } {
  const url = new URL(raw.trim());
  const query = new URLSearchParams(url.search);
  for (const name of reserved) query.delete(name);
  url.search = '';
  url.hash = '';
  return { base: url.toString().replace(/\/+$/, ''), query };
}

/** Add `query` to a request URL; parameters the request already carries win. */
export function appendQuery(requestURL: string, query: URLSearchParams): string {
  if (![...query.keys()].length) return requestURL;
  const url = new URL(requestURL);
  // Names the request sets itself win (Gemini's `alt=sse`); every value of the
  // others is kept, repeated parameters included (`?scope=a&scope=b`).
  const own = new Set(url.searchParams.keys());
  for (const [name, value] of query) if (!own.has(name)) url.searchParams.append(name, value);
  return url.toString();
}

/** Drop the query string (it may carry credentials) — for exports without secrets. */
export function withoutQuery(raw: string): string {
  try {
    const url = new URL(raw);
    if (!url.search) return raw;
    url.search = '';
    return url.toString();
  } catch {
    // A draft may hold an address that does not parse yet; its query can
    // still carry a credential.
    const cut = raw.indexOf('?');
    return cut < 0 ? raw : raw.slice(0, cut);
  }
}
