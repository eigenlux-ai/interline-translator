import { beforeEach, expect, it, vi } from 'vitest';

class Utterance {
  lang = '';
  onstart?: () => void;
  onend?: () => void;
  onerror?: () => void;
  constructor(public text: string) {}
}
/** The page and the extension share one queue; `cancel` empties all of it. */
let queue: Utterance[];
const synth = {
  speak: vi.fn((u: Utterance) => {
    queue.push(u);
    if (queue.length === 1) u.onstart?.();
  }),
  cancel: vi.fn(() => {
    for (const u of queue.splice(0)) u.onerror?.();
  }),
};
const finish = () => {
  queue.shift()!.onend?.();
  queue[0]?.onstart?.();
};
const texts = () => queue.map((u) => u.text);

let speech: typeof import('./speech');
beforeEach(async () => {
  queue = [];
  vi.clearAllMocks();
  vi.stubGlobal('speechSynthesis', synth);
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  vi.resetModules();
  speech = await import('./speech');
});

it('speaks in the language of the text and stops on request', () => {
  speech.speak('你好', 'zh-CN');
  expect(queue[0]).toMatchObject({ text: '你好', lang: 'zh-CN' });
  speech.stopSpeaking();
  expect(queue).toEqual([]);
});

it('starts over when asked again', () => {
  speech.speak('one', 'en');
  speech.speak('two', 'en');
  expect(texts()).toEqual(['two']);
});

it('leaves the speech of the page alone when ours never started or has ended', () => {
  speech.stopSpeaking();
  speech.speak('ours', 'en');
  finish();
  synth.speak(new Utterance('page'));
  speech.stopSpeaking();
  expect(synth.cancel).not.toHaveBeenCalled();
  expect(texts()).toEqual(['page']);
});

it('waits for the page to finish, and drops a queued reading once its turn comes', () => {
  synth.speak(new Utterance('page'));
  speech.speak('stale', 'en');
  speech.stopSpeaking();
  expect(texts()).toEqual(['page', 'stale']);
  finish();
  expect(queue).toEqual([]);
});

it('replaces a queued reading without interrupting the page', () => {
  synth.speak(new Utterance('page'));
  speech.speak('stale', 'en');
  speech.stopSpeaking();
  speech.speak('current', 'ja');
  expect(texts()[0]).toBe('page');
  finish();
  expect(queue).toHaveLength(1);
  expect(queue[0]).toMatchObject({ text: 'current', lang: 'ja' });
});
