/**
 * @module react-app/apps/selection/speech
 *
 * Reading a translation aloud. The page shares this speech queue and `cancel()`
 * empties all of it, so it is called only while our own reading is the one
 * being spoken. A reading still queued behind the page's speech cannot be
 * withdrawn; once stopped, it is cut off when its turn comes.
 */

let current: SpeechSynthesisUtterance | null = null;
let started = false;

export function speak(text: string, lang: string): void {
  if (!('speechSynthesis' in window)) return;
  stopSpeaking();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.onstart = () => {
    if (utterance === current) {
      started = true;
      return;
    }
    // Stopped while queued. Cancelling also drops its successor: queue that again.
    const next = current;
    current = null;
    window.speechSynthesis.cancel();
    if (next) speak(next.text, next.lang);
  };
  utterance.onend = utterance.onerror = () => {
    if (utterance === current) current = null;
  };
  current = utterance;
  started = false;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  const speaking = current !== null && started;
  current = null;
  if (speaking) window.speechSynthesis.cancel();
}
