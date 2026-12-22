/**
 * @module dom/skip-policy
 *
 * Decide whether a unit's text should be SKIPPED (already a language the user
 * reads) before we spend an RPC translating it. Division of labour with
 * `dom/filter`: filter prunes single NODES structurally (skip tags, editors,
 * our own output); this module judges a unit's TEXT by language.
 * Detection operates in three layers:
 *
 *   1. SCRIPT fast-path (sync, zero-cost): CJK scripts are decisive (kana ⇒ ja,
 *      hangul ⇒ ko, Han-dominant ⇒ zh). Evaluated synchronously before queuing.
 *   2. On-device DETECTOR (async): Uses Chrome's built-in `LanguageDetector` API
 *      for Latin and other languages, gated by minimum text length and confidence.
 *   3. POST-translation guard (caller): Checks if the engine returned the input unchanged.
 *
 * A hit means: the detected language is the TARGET or one of the user's
 * `skipLanguages` (the languages they already read). Chinese must match in
 * SCRIPT too: a Simplified page is not already zh-TW.
 */

import { normalizeLanguageCode } from '@/data/models/lang';

/** Tuning for the detector layer (the script fast-path is always exact). */
export const MIN_DETECT_LENGTH = 12; // shorter text detects unreliably → don't trust it
export const MIN_DETECT_CONFIDENCE = 0.5;

export interface SkipPolicy {
  /** Always skipped. */
  target: string;
  /** Extra languages the user reads. */
  skip: readonly string[];
  minLength: number;
  minConfidence: number;
}

/** Build a policy from config (fills the threshold constants). */
export function skipPolicy(target: string, skip: readonly string[]): SkipPolicy {
  return { target, skip, minLength: MIN_DETECT_LENGTH, minConfidence: MIN_DETECT_CONFIDENCE };
}

/** Base subtag, case-folded: 'zh-CN' → 'zh', 'EN' → 'en'. */
function base(lang: string): string {
  return lang.toLowerCase().split('-')[0];
}

/** Characters found in only one Chinese script: `s`implified or `t`raditional. */
let oneScript: Map<string, 's' | 't'> | undefined;

/**
 * GB 2312 (Simplified) and Big5 (Traditional) are the character lists: what one
 * has and the other lacks is decisive. The browser's own decoders spell them
 * out, so no table ships with the content script. Built on first use.
 */
function oneScriptChars(): Map<string, 's' | 't'> {
  if (oneScript) return oneScript;
  // Lead bytes × trail bytes of each hanzi area; unassigned pairs decode to U+FFFD.
  const chars = (encoding: string, leads: [number, number], trails: [number, number][]) => {
    const bytes: number[] = [];
    for (let lead = leads[0]; lead <= leads[1]; lead++)
      for (const [from, to] of trails) for (let trail = from; trail <= to; trail++) bytes.push(lead, trail);
    return new Set(new TextDecoder(encoding).decode(new Uint8Array(bytes)).match(/[一-鿿]/g));
  };
  const big5Trails: [number, number][] = [
    [0x40, 0x7e],
    [0xa1, 0xfe],
  ];
  const gb = chars('gbk', [0xb0, 0xf7], [[0xa1, 0xfe]]);
  // Big5 levels 1 and 2 end inside a row; past each end come Hong Kong additions, some of them Simplified.
  const big5 = new Set([
    ...chars('big5', [0xa4, 0xc5], big5Trails),
    ...chars('big5', [0xc6, 0xc6], [[0x40, 0x7e]]),
    ...chars('big5', [0xc9, 0xf8], big5Trails),
    ...chars(
      'big5',
      [0xf9, 0xf9],
      [
        [0x40, 0x7e],
        [0xa1, 0xd5],
      ]
    ),
  ]);
  oneScript = new Map();
  for (const c of gb) if (!big5.has(c)) oneScript.set(c, 's');
  for (const c of big5) if (!gb.has(c)) oneScript.set(c, 't');
  return oneScript;
}

/** The script most one-script characters belong to, or null when there is no majority. */
function chineseScript(text: string): 'zh-CN' | 'zh-TW' | null {
  let balance = 0;
  for (const c of text) {
    const script = oneScriptChars().get(c);
    if (script) balance += script === 't' ? 1 : -1;
  }
  return balance === 0 ? null : balance > 0 ? 'zh-TW' : 'zh-CN';
}

/**
 * True if text in a detected language matches the target or a skip language, by
 * base subtag. Chinese is told apart by the text itself, never by the detected
 * code (a detector may say plain `zh` for either script); text that fits both
 * scripts matches any Chinese.
 */
function matchesPolicy(lang: string, text: string, policy: SkipPolicy): boolean {
  const b = base(lang);
  const same = [policy.target, ...policy.skip].filter((l) => base(l) === b);
  if (b !== 'zh' || !same.length) return same.length > 0;
  const script = chineseScript(text);
  return script === null || same.some((l) => normalizeLanguageCode(l) === script);
}

/**
 * The language a text's SCRIPT decisively indicates, or null when the script
 * isn't decisive (Latin could be any of dozens of languages). Conservative on
 * mixed text — only calls it Chinese when Han dominates, so a mostly-English line
 * with one Chinese word stays unknown (→ gets translated).
 *
 * Kana and hangul must dominate too, but against foreign WORDS, not letters:
 * a character carries about as much as a word, and Japanese or Korean prose is
 * full of long Latin product names.
 */
function scriptLang(text: string): 'ja' | 'ko' | 'zh' | null {
  const count = (chars: RegExp) => (text.match(chars) ?? []).length;
  const kana = count(/[぀-ヿ]/gu); // hiragana + katakana
  const hangul = count(/[가-힯ᄀ-ᇿ]/gu); // syllables + jamo
  const han = count(/[一-鿿㐀-䶿]/gu);
  if (kana || hangul) {
    const words = count(/(?:(?![぀-ヿ가-힯ᄀ-ᇿ一-鿿㐀-䶿])\p{L})+/gu);
    if (kana + hangul + han < words) return null;
    return kana >= hangul ? 'ja' : 'ko';
  }
  const latin = count(/[a-z]/giu);
  return han > 0 && han >= latin ? 'zh' : null;
}

/** Layer 1 — synchronous, exact for CJK. True ⇒ skip without queuing/translating. */
export function scriptSaysSkip(text: string, policy: SkipPolicy): boolean {
  const lang = scriptLang(text);
  return lang !== null && matchesPolicy(lang, text, policy);
}

// ---- Layer 2: Chrome on-device LanguageDetector (best-effort, cached) ----

interface Detector {
  detect(text: string): Promise<Array<{ detectedLanguage: string; confidence: number }>>;
}
interface DetectorCtor {
  availability?: () => Promise<string>;
  create: () => Promise<Detector>;
}

// undefined = not probed yet, null = probed-unavailable, Detector = ready.
let cached: Detector | null | undefined;
let probing = false;
let lastProbe = 0;

/** When unavailable, re-check availability at most this often. Lets a model the
 *  user downloads on the OPTIONS PAGE get picked up here (a different realm, but
 *  availability is a browser-wide fact) without a page reload. */
const REPROBE_MS = 60_000;

/** Return the on-device detector if ready; otherwise kick off creation in the
 *  background and return null so the caller falls back this time. Re-probes after
 *  REPROBE_MS while unavailable. Never throws and never blocks on a download. */
function readyDetector(win: (Window & typeof globalThis) | null | undefined): Detector | null {
  if (cached) return cached; // ready — keep it forever
  if (probing) return null;
  // cached === null means we probed and the model wasn't present; only re-probe
  // once the TTL has elapsed. cached === undefined means never probed → probe now.
  if (cached === null && Date.now() - lastProbe < REPROBE_MS) return null;
  probing = true;
  lastProbe = Date.now();
  const Ctor = (win ?? globalThis) as unknown as { LanguageDetector?: DetectorCtor };
  const LD = Ctor.LanguageDetector;
  if (!LD?.create) {
    cached = null;
    probing = false;
    return null;
  }
  void (async () => {
    try {
      const availability = LD.availability ? await LD.availability() : 'available';
      // Only create when the model is already present. Downloading it needs a
      // USER GESTURE (Chrome throws otherwise) — that's the options page's job
      // (services/detect/model). Until then we stay null and fall back.
      cached = availability === 'available' ? await LD.create() : null;
    } catch {
      cached = null;
    } finally {
      probing = false;
    }
  })();
  return null;
}

/** Layer 2 — async. True ⇒ the on-device detector is confident the text is the
 *  target or a skip language. False (fall through) on short text / low confidence
 *  / detector unavailable. */
export async function detectSaysSkip(
  text: string,
  policy: SkipPolicy,
  win: (Window & typeof globalThis) | null | undefined
): Promise<boolean> {
  if (text.length < policy.minLength) return false;
  const det = readyDetector(win);
  if (!det) return false;
  try {
    const top = (await det.detect(text))?.[0];
    return !!top && top.confidence >= policy.minConfidence && matchesPolicy(top.detectedLanguage, text, policy);
  } catch {
    return false;
  }
}

/** Test-only: reset the cached detector between cases. */
export function __resetDetectorCache(): void {
  cached = undefined;
  probing = false;
  lastProbe = 0;
}
