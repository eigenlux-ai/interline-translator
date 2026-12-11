import { describe, expect, it, vi } from 'vitest';
import { inputSenderContext } from './input-sender';

const ID = 'extension-id';
const frame = (url: string, origin: string | undefined, tabUrl: string | undefined, frameId = 3) => ({
  id: ID,
  url,
  origin,
  frameId,
  documentId: 'doc',
  tab: { id: 7, url: tabUrl },
});
const hostsOf = async (sender: ReturnType<typeof frame>, top?: string | null | Error) => {
  const ask = vi.fn(async () => {
    if (top instanceof Error) throw top;
    return top;
  });
  const context = await inputSenderContext(sender, ID, ask);
  return { hosts: context?.hosts ?? null, hostname: context?.hostname, asked: ask.mock.calls.length > 0 };
};

describe('inputSenderContext', () => {
  it('gates a frame by its own site and the top site', async () => {
    expect(await hostsOf(frame('https://editor.test/e', 'https://editor.test', 'https://mail.test/'))).toEqual({
      hosts: ['mail.test', 'editor.test'],
      hostname: 'editor.test',
      asked: false,
    });
  });

  it('uses the top document as both layers for the main frame', async () => {
    expect(await hostsOf(frame('https://mail.test/', 'https://mail.test', 'https://mail.test/', 0))).toEqual({
      hosts: ['mail.test'],
      hostname: 'mail.test',
      asked: false,
    });
  });

  it.each(['file:///Users/me/page.html', 'data:text/html,x', 'chrome://newtab/', 'chrome-extension://abc/p.html'])(
    'skips a top document without a website (%s)',
    async (tabUrl) => {
      expect(await hostsOf(frame('https://editor.test/e', 'https://editor.test', tabUrl))).toEqual({
        hosts: ['editor.test'],
        hostname: 'editor.test',
        asked: false,
      });
    }
  );

  it.each(['about:blank', '', undefined])('asks the top frame when the top URL is %j', async (tabUrl) => {
    expect(await hostsOf(frame('https://editor.test/e', 'https://editor.test', tabUrl), 'mail.test')).toEqual({
      hosts: ['mail.test', 'editor.test'],
      hostname: 'editor.test',
      asked: true,
    });
  });

  it.each([undefined, null, '', new Error('no receiver')])(
    'fails closed when the top frame cannot name its site (%s)',
    async (top) => {
      expect(
        (await hostsOf(frame('https://editor.test/e', 'https://editor.test', 'about:blank'), top)).hosts
      ).toBeNull();
    }
  );

  it.each(['about:srcdoc', 'about:blank'])('fails closed for an opaque %s frame', async (url) => {
    // Safari reports "null" for every about:blank, so "null" cannot mean "no site".
    expect((await hostsOf(frame(url, 'null', 'https://mail.test/'))).hosts).toBeNull();
  });

  it.each(['filesystem:https://mail.test/temporary/c.html', 'blob:https://mail.test/x'])(
    'asks the top frame for a top URL of another scheme (%s)',
    async (tabUrl) => {
      expect(await hostsOf(frame('https://editor.test/e', 'https://editor.test', tabUrl), 'mail.test')).toEqual({
        hosts: ['mail.test', 'editor.test'],
        hostname: 'editor.test',
        asked: true,
      });
      expect((await hostsOf(frame('https://editor.test/e', 'https://editor.test', tabUrl))).hosts).toBeNull();
    }
  );

  it('gates a sandboxed document at a web URL by that URL', async () => {
    expect((await hostsOf(frame('https://editor.test/e', 'null', 'https://mail.test/'))).hosts).toEqual([
      'mail.test',
      'editor.test',
    ]);
  });

  it('gates an inherited frame by the origin it inherits', async () => {
    expect((await hostsOf(frame('about:srcdoc', 'https://editor.test', 'https://mail.test/'))).hosts).toEqual([
      'mail.test',
      'editor.test',
    ]);
  });

  it.each([
    ['an inherited frame without an origin', frame('about:blank', undefined, 'https://mail.test/')],
    ['an unknown own URL', frame('blob:https://editor.test/x', 'https://editor.test', 'https://mail.test/')],
    ['a foreign sender', { ...frame('https://editor.test/e', 'https://editor.test', 'https://mail.test/'), id: 'x' }],
    [
      'a sender outside a tab',
      { ...frame('https://editor.test/e', 'https://editor.test', 'https://mail.test/'), tab: undefined },
    ],
  ])('fails closed for %s', async (_, sender) => {
    expect((await hostsOf(sender as ReturnType<typeof frame>, 'mail.test')).hosts).toBeNull();
  });
});
