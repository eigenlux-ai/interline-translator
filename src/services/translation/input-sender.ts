type Sender = {
  id?: string;
  url?: string;
  origin?: string;
  frameId?: number;
  documentId?: string;
  tab?: { id?: number; url?: string };
};

function webHostname(raw?: string): string | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.hostname;
  } catch {
    return undefined;
  }
}

const isInherited = (url = '') => /^(about:blank|about:srcdoc)(?:[?#]|$)/.test(url);

/**
 * about:blank and srcdoc belong to the origin they inherit. An opaque ("null")
 * one has no site we can trust: Safari reports "null" for every about:blank.
 */
const ownSite = (sender: Sender) =>
  webHostname(sender.url) ?? (isInherited(sender.url) ? webHostname(sender.origin) : undefined);

const SITELESS = new Set([
  'file:',
  'data:',
  'chrome:',
  'edge:',
  'chrome-extension:',
  'moz-extension:',
  'safari-web-extension:',
]);

/** A top URL that names a document without a website: local files, data URLs, browser and extension pages. */
function siteless(raw: string): boolean {
  try {
    return SITELESS.has(new URL(raw).protocol);
  } catch {
    return false;
  }
}

/**
 * Scope draft translation to the sites the requesting frame belongs to. Its own
 * site comes from browser-supplied sender metadata. The top site comes from
 * `sender.tab.url`. When that URL is hidden or says nothing (an empty or
 * about:blank popup), `askTopSite` asks our own content script in the top
 * frame, which the page cannot answer for.
 */
export async function inputSenderContext(
  sender: Sender | undefined,
  extensionId: string,
  askTopSite: (tabId: number) => Promise<string | null | undefined>
) {
  if (sender?.id !== extensionId || sender.tab?.id === undefined) return null;
  const hostname = ownSite(sender);
  if (!hostname) return null;
  // The top document's site; null when it has none (its rule is skipped), and
  // undefined when it may have one we cannot see (translation is off).
  let top: string | null | undefined = hostname;
  if (sender.frameId !== 0) {
    const url = sender.tab.url ?? '';
    top = webHostname(url) ?? (siteless(url) ? null : (await askTopSite(sender.tab.id).catch(() => null)) || undefined);
  }
  if (top === undefined) return null;
  return {
    hostname,
    hosts: top ? [...new Set([top, hostname])] : [hostname],
    owner: `${sender.tab.id}:${sender.documentId ?? sender.url ?? ''}`,
  };
}
