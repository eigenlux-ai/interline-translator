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

/** Scope draft translation to browser-supplied document and tab metadata. */
export function inputSenderContext(sender: Sender | undefined, extensionId: string) {
  if (sender?.id !== extensionId || sender.tab?.id === undefined) return null;
  const inherited = /^(about:blank|about:srcdoc)(?:[?#]|$)/.test(sender.url ?? '');
  const hostname = webHostname(inherited ? sender.origin : sender.url);
  const topHostname = sender.frameId === 0 ? hostname : webHostname(sender.tab.url);
  if (!hostname || !topHostname) return null;
  return {
    hostname,
    hosts: [...new Set([topHostname, hostname])],
    owner: `${sender.tab.id}:${sender.documentId ?? sender.url ?? ''}`,
  };
}
