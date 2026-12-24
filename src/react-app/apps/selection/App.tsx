/**
 * @module react-app/apps/selection
 *
 * Selection translation: when the user selects text on the host page, a small cinnabar pill
 * appears at the selection; clicking it streams the translation into a card
 * (kai font, translation only — no explanation). Lives in a shadow surface, so
 * its styles are fully isolated from the host page.
 *
 * Selection is read from the HOST page (content scripts share the DOM). We tag
 * our own UI with data-omni-selection-ui and ignore mouseups inside it, so
 * interacting with the pill/card doesn't dismiss it.
 */

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Group,
  Paper,
  Skeleton,
  Text,
  Tooltip,
  Transition,
  UnstyledButton,
  useMantineContext,
  useMantineTheme,
  VisuallyHidden,
} from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { useSurfaceColorScheme } from '@/surface/use-color-scheme';
import { dropInventedPlaceholders } from '@/core/placeholders';
import { showProviderNotice } from '@/react-app/apps/provider-notice/App';
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  PinIcon,
  RefreshIcon,
  SparklesIcon,
  VolumeIcon,
} from '@/react-app/components/icons';
import { humanizeError } from '@/react-app/error-copy';
import { usePointerDrag, type DragPoint } from '@/react-app/hooks/usePointerDrag';
import { usePublicConfig } from '@/react-app/hooks/usePublicConfig';
import { userClicksOnly } from '@/react-app/user-click';
import { Z_INDEX } from '@/constants';
import { RTL_UI_LANGS } from '@/data/models/lang';
import { selectionSourceText } from '@/dom/rendered-text';
import { selectionNeighbors } from '@/dom/selection-context';
import overlays from '@/entrypoints/float-ui.content/Overlays.module.css';
import { syncUiLocaleFrom } from '@/i18n';
import { m } from '@/paraglide/messages.js';
import { isSiteEnabled } from '@/services/config/site-control';
import { SelectionProviderError } from '@/services/stream';
import { streamAnnotate, streamTranslate } from '@/services/stream/client';
import { speak, stopSpeaking } from './speech';

interface SelectionInfo {
  text: string;
  x: number;
  y: number;
  /** Paragraphs before/after the selection — captured at selection time (the
   *  live Selection is gone by the time the user clicks Translate). */
  neighbors: string[];
}

interface Failure {
  cause?: string;
  announced?: boolean;
}

interface StreamState {
  text: string;
  loading?: boolean;
  failure?: Failure;
}

const emptyStream: StreamState = { text: '' };

async function readCardStream(
  openStream: (signal: AbortSignal) => AsyncIterable<string>,
  signal: AbortSignal,
  update: (state: StreamState) => void
) {
  let text = '';
  update({ text, loading: true });
  try {
    for await (const delta of openStream(signal)) {
      if (signal.aborted) return;
      text += delta;
      update({ text, loading: true });
    }
    if (!signal.aborted) update({ text, failure: text.trim() ? undefined : {} });
  } catch (error) {
    if (signal.aborted) return;
    update({
      text,
      failure: {
        cause: error instanceof Error ? error.message : String(error),
        announced: error instanceof SelectionProviderError && showProviderNotice(error.notice),
      },
    });
  }
}

const MAX_SELECTION = 5000;

/**
 * Keys that move or extend the caret. A keyup on one of these means a keyboard
 * selection gesture just settled: with Shift it may have grown a selection,
 * without it the selection collapsed. Both end in the same settle pass, which
 * decides show-or-dismiss — so a plain arrow can never leave a stale pill
 * anchored at a caret the user has already walked away from.
 */
const CARET_KEYS: Record<string, true> = {
  ArrowLeft: true,
  ArrowRight: true,
  ArrowUp: true,
  ArrowDown: true,
  Home: true,
  End: true,
  PageUp: true,
  PageDown: true,
};

/**
 * Keyup, not keydown, and coalesced by KEY_SETTLE_MS: a held arrow fires one
 * keyup at release, and a burst of deliberate presses collapses into a single
 * settle. The pill must never chase a selection the user is still extending.
 */
const KEY_SETTLE_MS = 180;

function isSelectionGesture(e: KeyboardEvent): boolean {
  if (CARET_KEYS[e.key]) return true;
  // Ctrl/⌘-A takes the whole document in one stroke — the other way a keyboard
  // user arrives at a selection without ever touching an arrow.
  return (e.key === 'a' || e.key === 'A') && (e.ctrlKey || e.metaKey);
}

/**
 * Emphasize "anchor" quotes in annotation notes — the passage-mode prompt makes
 * each note begin with the exact source fragment it explains, so the eye can
 * jump from note to word. Plain string transform over the streaming text;
 * unmatched/unclosed quotes pass through untouched.
 */
function renderNoteAnchors(notes: string): React.ReactNode {
  const parts = notes.split(/(「[^」\n]{1,24}」)/);
  if (parts.length === 1) return notes;
  return parts.map((part, i) =>
    part.startsWith('「') && part.endsWith('」') ? (
      <span key={i} style={{ fontWeight: 600 }}>
        {part}
      </span>
    ) : (
      part
    )
  );
}

/**
 * Caret rect at the selection FOCUS — where the user actually released the
 * drag (backward selections put focus at the START; that is still where the
 * hand is). A selection's bounding box anchors the pill at the block's
 * bottom-left, which on wide rows (GitHub issue lists) lands hundreds of px
 * from the release point. Chrome returns a caret-height rect for a collapsed
 * range in text; empty/odd positions fall back to null (caller uses the
 * mouseup point, then the bounding box).
 */
function caretRectAtFocus(s: Selection): DOMRect | null {
  if (!s.focusNode) return null;
  const r = document.createRange();
  try {
    r.setStart(s.focusNode, s.focusOffset);
    r.collapse(true);
  } catch {
    return null;
  }
  const rect = r.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0 && rect.x === 0 && rect.y === 0) {
    const rects = r.getClientRects();
    return rects.length > 0 ? rects[0] : null;
  }
  return rect;
}

function isOwnUi(e: Event): boolean {
  return e.composedPath().some((n) => (n as HTMLElement)?.dataset?.omniSelectionUi !== undefined);
}

/** Capture before the pill unmounts: moving focus into the shadow can collapse a backwards page selection. */
function capturePageSelection() {
  const selection = window.getSelection();
  if (!selection?.anchorNode || !selection.focusNode) return null;
  const { anchorNode, focusNode, anchorOffset, focusOffset } = selection;
  return () => {
    if (
      anchorNode.isConnected &&
      focusNode.isConnected &&
      (selection.anchorNode !== anchorNode ||
        selection.focusNode !== focusNode ||
        selection.anchorOffset !== anchorOffset ||
        selection.focusOffset !== focusOffset)
    ) {
      try {
        selection.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
      } catch {
        // The page may have shortened a still-connected text node since capture.
      }
    }
  };
}

/**
 * Copy where `navigator.clipboard` is missing (http pages) or refuses. The
 * legacy command copies the focused field's selection, so focus and the page
 * selection move for a moment and are put back.
 */
function copyWithCommand(text: string, container: HTMLElement): boolean {
  const restoreSelection = capturePageSelection();
  const focused = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;opacity:0';
  // The page's own copy handlers must not rewrite or block this one.
  field.addEventListener('copy', (e) => e.stopPropagation());
  container.append(field);
  field.focus({ preventScroll: true });
  field.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    // Unsupported: reported like a refused copy.
  }
  field.remove();
  focused?.focus({ preventScroll: true });
  restoreSelection?.();
  return copied;
}

export default function SelectionApp() {
  const theme = useMantineTheme();
  const reducedMotion = useReducedMotion(undefined, { getInitialValueInEffect: false });
  const scheme = useSurfaceColorScheme(useMantineContext().colorScheme);
  const [sel, setSel] = useState<SelectionInfo | null>(null);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  /** Where the user last dragged the card (fixed left/top). Overrides the
   *  selection anchor for THIS showing only — never persisted; a new selection
   *  or a dismiss drops it and the card falls back to the anchor. */
  const [manualPos, setManualPos] = useState<DragPoint | null>(null);
  const [{ text: result, loading, failure }, setTranslation] = useState(emptyStream);
  /** The language the result was requested in; the setting may change while the card is open. */
  const [resultLang, setResultLang] = useState('');
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [{ text: notes, loading: notesLoading, failure: notesFailure }, setNotes] = useState(emptyStream);
  const [config] = usePublicConfig();
  const siteEnabled = !!config && isSiteEnabled(config.siteControl, location.hostname);
  // annotation — the reader's-companion notes under the translation. LLM-only: with
  // the free MT as the default engine the affordance simply doesn't exist.
  const canAnnotate = config ? config.defaultProviderKind !== '' && config.defaultProviderKind !== 'google-mt' : false;
  // The card speaks the language its user reads; synced before any m.*() below.
  const locale = syncUiLocaleFrom(config);
  const reqId = useRef(0);
  const copiedTimer = useRef<number | undefined>(undefined);
  const pending = useRef<AbortController | null>(null);
  const invalidate = useCallback(() => {
    reqId.current++;
    window.clearTimeout(copiedTimer.current);
    pending.current?.abort();
    pending.current = null;
    stopSpeaking();
  }, []);
  useEffect(() => () => invalidate(), [invalidate]);
  const pillRef = useRef<HTMLButtonElement>(null);
  /** The showing pill was summoned by the keyboard, and no Tab has claimed it yet. */
  const pillAwaitsTab = useRef(false);
  const focusCardOnMount = useRef<{ restoreSelection: ReturnType<typeof capturePageSelection> } | null>(null);
  const focusCardEntry = useCallback((button: HTMLButtonElement | null) => {
    if (button && focusCardOnMount.current) {
      const { restoreSelection } = focusCardOnMount.current;
      focusCardOnMount.current = null;
      button.focus({ preventScroll: true });
      restoreSelection?.();
    }
  }, []);

  // ── Positioning: the container is fixed at the selection anchor, or at the
  //    spot the user dragged it to (manualPos). Either way it is clamped into
  //    the viewport with an 8px margin, using the SAME bounds for both. ──
  const width = open ? 348 : 36;
  const cardMaxH = Math.min(window.innerHeight * 0.4, 480);
  const clampToViewport = useCallback(
    (p: DragPoint): DragPoint => {
      // Bounds read at CALL time: a resize mid-gesture must clamp against the
      // viewport that exists now, not the one captured at render/subscribe.
      const maxH = Math.min(window.innerHeight * 0.4, 480);
      return {
        x: Math.max(8, Math.min(p.x, window.innerWidth - width - 8)),
        y: Math.max(8, Math.min(p.y, window.innerHeight - (open ? maxH + 8 : 40))),
      };
    },
    [open, width]
  );

  // True from drag start to drag end — kept in a ref so the scroll listener
  // (subscribed once) can tell "a drag is in flight" without re-subscribing.
  const dragActive = useRef(false);
  const drag = usePointerDrag({
    // The grab offset must be measured from where the box RENDERS (clamped) —
    // a raw anchor outside the viewport would make the card jump on first move.
    position: clampToViewport(manualPos ?? (sel ? { x: sel.x, y: sel.y + 6 } : { x: 0, y: 0 })),
    clamp: clampToViewport,
    onDragStart: () => {
      dragActive.current = true;
    },
    onDrag: (pos) => setManualPos(pos),
    onDragEnd: () => {
      dragActive.current = false;
    },
  });

  // A viewport change must never leave a dragged card stranded off-screen:
  // re-clamp the manual position (the anchor case re-clamps on every render).
  useEffect(() => {
    const onResize = () => {
      setManualPos((p) => {
        if (!p) return p;
        const c = clampToViewport(p);
        return c.x === p.x && c.y === p.y ? p : c;
      });
    };
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, [clampToViewport]);

  const dismiss = useCallback(() => {
    invalidate();
    focusCardOnMount.current = null;
    setSel(null);
    setOpen(false);
    setPinned(false);
    setManualPos(null); // the dragged spot dies with the showing
    pillAwaitsTab.current = false;
  }, [invalidate]);

  useEffect(() => {
    let timer: number | undefined;
    /**
     * A selection gesture finished: measure what is selected and (re)anchor the
     * pill, or dismiss when nothing translatable is left.
     */
    const settle = (point: { x: number; y: number } | null) => {
      if (pinned) return;
      const s = window.getSelection();
      const text = s && s.rangeCount > 0 ? selectionSourceText(s, MAX_SELECTION) : '';
      if (!text || text.length > MAX_SELECTION) {
        dismiss();
        return;
      }
      const rect = s!.getRangeAt(0).getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const caret = caretRectAtFocus(s!);
      const ax = caret ? caret.left : point?.x || rect.left;
      const ay = caret ? caret.bottom : point?.y || rect.bottom;
      invalidate();
      pillAwaitsTab.current = point === null;
      focusCardOnMount.current = null;
      // A NEW selection re-anchors from scratch — a dragged spot belongs to the
      // showing it was dragged in (pinned never reaches here, so a pinned card
      // keeps its dragged position across selections).
      setManualPos(null);
      setSel({ text, x: ax, y: ay, neighbors: selectionNeighbors(s!) });
      setOpen(false);
      setTranslation(emptyStream);
    };
    const schedule = (delay: number, point: { x: number; y: number } | null) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => settle(point), delay);
    };
    const onMouseUp = (e: MouseEvent) => {
      if (isOwnUi(e) || pinned) return;
      schedule(0, { x: e.clientX, y: e.clientY });
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (isOwnUi(e) || !isSelectionGesture(e) || pinned) return;
      schedule(KEY_SETTLE_MS, null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dismiss();
        return;
      }
      if (e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
      if (!pillAwaitsTab.current || !pillRef.current) return;
      const active = document.activeElement?.tagName;
      if (active && active !== 'BODY' && active !== 'HTML') return;
      pillAwaitsTab.current = false;
      e.preventDefault();
      const restoreSelection = capturePageSelection();
      pillRef.current.focus({ preventScroll: true });
      restoreSelection?.();
    };
    const onScroll = (e: Event) => {
      // A drag in flight is NOT a page walk-away: a scroll landing mid-gesture
      // (touch, kinetic) must not yank the card out from under the pointer.
      if (isOwnUi(e) || pinned || dragActive.current) return;
      dismiss();
    };
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('keyup', onKeyUp);
    document.addEventListener('keydown', onKey);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [dismiss, pinned, invalidate]);

  useEffect(() => {
    // A storage policy change must invalidate the active stream and its transient UI.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (config && !siteEnabled) dismiss();
  }, [config, siteEnabled, dismiss]);

  const annotate = (source: string, translation: string) => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    return readCardStream(
      (signal) => streamAnnotate({ text: source, translation, target: '' }, undefined, signal),
      controller.signal,
      setNotes
    );
  };

  /**
   * Whether the card's latest translation was a re-translate. A failed one
   * must be RETRIED as one: its old cached translation is still there, and an
   * ordinary retry would hand back exactly what the user just rejected.
   */
  const lastFresh = useRef(false);
  /** `fresh`: re-translate, skipping any cached translation of this selection (one request only). */
  const translate = (fresh = false) => {
    if (!sel || !siteEnabled) return;
    lastFresh.current = fresh;
    invalidate();
    const controller = new AbortController();
    pending.current = controller;
    setOpen(true);
    setResultLang(config.translate.target);
    setCopied(false);
    setCopyFailed(false);
    setNotesOpen(false);
    setNotes(emptyStream);
    return readCardStream(
      (signal) =>
        streamTranslate(
          {
            text: sel.text,
            source: 'auto',
            target: '',
            context: {
              domain: location.hostname || undefined,
              title: document.title.trim().slice(0, 200) || undefined,
              neighbors: sel.neighbors.length ? sel.neighbors : undefined,
            },
            ...(fresh ? { freshSince: Date.now() } : {}),
          },
          undefined,
          signal
        ),
      controller.signal,
      (state) => setTranslation({ ...state, text: dropInventedPlaceholders(state.text, sel.text) })
    );
  };

  const copyResult = async () => {
    const id = reqId.current;
    let done = false;
    if (navigator.clipboard) {
      done = await navigator.clipboard.writeText(result).then(
        () => true,
        () => false
      );
      if (id !== reqId.current) return;
    }
    done ||= !!rootRef.current && copyWithCommand(result, rootRef.current);
    window.clearTimeout(copiedTimer.current);
    setCopyFailed(!done);
    if (!done) return setCopied(false);
    setCopied(true);
    copiedTimer.current = window.setTimeout(() => setCopied(false), 1200);
  };

  if (!sel || !siteEnabled) return null;
  const other = theme.other as {
    fontKai?: string;
    gloss: { light: string; dark: string };
    inkSoft: { light: string; dark: string };
  };
  const fontKai = other.fontKai;
  const error = failure && (failure.cause === undefined ? m.common_translate_failed() : humanizeError(failure.cause));
  const notesError =
    notesFailure && (notesFailure.cause === undefined ? m.sel_notes_failed() : humanizeError(notesFailure.cause));

  // Dragged spot wins; otherwise the selection anchor. Same clamp either way.
  const anchor = manualPos ?? { x: sel.x, y: sel.y + 6 };
  const { x: left, y: top } = clampToViewport(anchor);

  return (
    <Box
      ref={rootRef}
      data-omni-selection-ui=""
      onKeyDown={(e) => {
        if (e.key === 'Escape') dismiss();
      }}
      style={{
        position: 'fixed',
        left,
        top,
        zIndex: Z_INDEX.popover,
      }}
    >
      <VisuallyHidden role="status" aria-atomic="true">
        {open && !loading && !failure?.announced && (error || (result && m.sel_translation_complete()))}
      </VisuallyHidden>
      {!open && (
        <UnstyledButton
          ref={pillRef}
          {...userClicksOnly}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            focusCardOnMount.current = e.detail === 0 ? { restoreSelection: capturePageSelection() } : null;
            void translate();
          }}
          title={m.sel_translate_aria()}
          aria-label={m.sel_translate_aria()}
          data-testid="omni-selection-pill"
          className={overlays.pill}
          style={{ fontFamily: fontKai }}
        >
          译
        </UnstyledButton>
      )}

      {/* Selection card */}
      {sel && (
        <Transition
          mounted={open}
          transition="fade-up"
          duration={reducedMotion ? 0 : 180}
          exitDuration={0}
          timingFunction="cubic-bezier(0.22, 1, 0.36, 1)"
        >
          {(enter) => (
            <Paper
              role="region"
              aria-label={m.sel_translate_aria()}
              className={overlays.card}
              radius="lg"
              style={{
                ...enter,
                width: 340,
                maxWidth: 'calc(100vw - 24px)',
                maxHeight: cardMaxH,
                display: 'flex',
                flexDirection: 'column',
                border: '1px solid var(--interline-hair)',
                boxShadow: theme.shadows.lg,
                overflow: 'hidden',
              }}
            >
              {/* Header — the drag handle: its blank area (translation badge + Badge
                  included, the action buttons NOT) moves the card. */}
              <Group
                justify="space-between"
                align="center"
                ps={16}
                pe={10}
                py={8}
                wrap="nowrap"
                data-testid="omni-selection-drag-handle"
                onPointerDown={(e: ReactPointerEvent) => {
                  // The buttons share the handle's blank area but are not part
                  // of it: their presses keep their clicks (never preventDefault
                  // them), and only a press off them starts a drag.
                  if ((e.target as HTMLElement).closest('button')) return;
                  drag.onPointerDown(e);
                }}
                onPointerMove={drag.onPointerMove}
                onPointerUp={drag.onPointerUp}
                onPointerCancel={drag.onPointerCancel}
                onLostPointerCapture={drag.onLostPointerCapture}
                style={{
                  borderBottom: '1px solid var(--interline-hair)',
                  cursor: drag.dragging ? 'grabbing' : 'grab',
                  userSelect: 'none', // the Body keeps its text selectable
                  touchAction: 'none', // touch drags must not scroll the host page
                }}
              >
                <Group gap={8} align="center">
                  <Box
                    aria-hidden
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      background: 'var(--mantine-color-cinnabar-filled)',
                      color: '#FFFDF8',
                      fontFamily: fontKai,
                      fontSize: 12,
                      lineHeight: '20px',
                      textAlign: 'center',
                      userSelect: 'none',
                      fontWeight: 600,
                    }}
                  >
                    译
                  </Box>
                  <Badge size="md" fz={12} tt="none" c="dimmed" variant="subtle" color="gray">
                    {m.display_translation()}
                  </Badge>
                </Group>

                <Group gap={4} align="center">
                  {result && !loading && !error && (
                    <>
                      <Tooltip label={m.sel_speak()} withArrow>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color="gray"
                          onClick={() => speak(result, resultLang)}
                          aria-label={m.sel_speak()}
                        >
                          <VolumeIcon width={16} height={16} />
                        </ActionIcon>
                      </Tooltip>
                      <Tooltip label={copied ? m.gloss_copied() : m.sel_copy()} withArrow>
                        <ActionIcon
                          size="sm"
                          variant="subtle"
                          color={copied ? 'cinnabar' : 'gray'}
                          onClick={() => void copyResult()}
                          aria-label={copied ? m.gloss_copied() : m.sel_copy()}
                        >
                          {copied ? <CheckIcon width={16} height={16} /> : <CopyIcon width={16} height={16} />}
                        </ActionIcon>
                      </Tooltip>
                    </>
                  )}
                  {/* Stays mounted (inert) while its own request runs, so a
                      keyboard user keeps focus on it. */}
                  {((result && !loading && !error) || (loading && lastFresh.current)) && (
                    <Tooltip label={m.sel_retranslate()} withArrow>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="gray"
                        aria-disabled={loading || undefined}
                        data-disabled={loading || undefined}
                        {...userClicksOnly}
                        onClick={() => {
                          if (!loading) void translate(true);
                        }}
                        aria-label={m.sel_retranslate()}
                      >
                        <RefreshIcon width={16} height={16} />
                      </ActionIcon>
                    </Tooltip>
                  )}

                  <Tooltip label={pinned ? m.sel_unpin() : m.sel_pin()} withArrow>
                    <ActionIcon
                      size="sm"
                      variant={pinned ? 'light' : 'subtle'}
                      color={pinned ? 'cinnabar' : 'gray'}
                      onClick={() => setPinned(!pinned)}
                      aria-label={pinned ? m.sel_unpin() : m.sel_pin()}
                    >
                      <PinIcon width={16} height={16} />
                    </ActionIcon>
                  </Tooltip>

                  <Tooltip label={m.common_close()} withArrow>
                    <ActionIcon
                      ref={focusCardEntry}
                      size="sm"
                      variant="subtle"
                      color="gray"
                      onClick={dismiss}
                      aria-label={m.common_close()}
                    >
                      <CloseIcon width={16} height={16} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              </Group>

              {/* Body */}
              <Box px={16} py={12} style={{ overflowY: 'auto', flex: 1 }}>
                {loading && !result ? (
                  <Box py={4}>
                    <Skeleton height={14} radius="sm" mb={8} width="90%" />
                    <Skeleton height={14} radius="sm" mb={8} width="75%" />
                    <Skeleton height={14} radius="sm" width="50%" />
                    <Text mt={8} style={{ fontFamily: fontKai, fontSize: 12, color: other.inkSoft[scheme] }}>
                      {m.common_translating()}
                    </Text>
                  </Box>
                ) : error ? (
                  <Group gap="sm" wrap="nowrap">
                    <Text size="sm" c="var(--glass-error)">
                      {error}
                    </Text>
                    <UnstyledButton
                      {...userClicksOnly}
                      onClick={() => void translate(lastFresh.current)}
                      className={overlays.link}
                      fz={14}
                    >
                      {m.common_retry()}
                    </UnstyledButton>
                  </Group>
                ) : (
                  <>
                    <Text
                      lang={resultLang}
                      dir="auto"
                      style={{
                        fontFamily: fontKai,
                        fontSize: 15,
                        lineHeight: 1.8,
                        color: other.gloss[scheme],
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        letterSpacing: '0.01em',
                      }}
                    >
                      {result}
                    </Text>
                    {copyFailed && (
                      <Text size="xs" c="var(--glass-error)" mt={8} role="alert">
                        {m.sel_copy_failed()}
                      </Text>
                    )}

                    {canAnnotate && result && !loading && (
                      <Box {...userClicksOnly} mt={12} pt={8} style={{ borderTop: '1px solid var(--interline-hair)' }}>
                        <UnstyledButton
                          onClick={() => {
                            const next = !notesOpen;
                            setNotesOpen(next);
                            if (next && !notes && !notesLoading) void annotate(sel.text, result);
                          }}
                          aria-expanded={notesOpen}
                          className={overlays.link}
                          style={{ fontFamily: fontKai, fontWeight: 600 }}
                        >
                          <SparklesIcon width={12} height={12} />
                          {`${m.sel_notes()} ${notesOpen ? '▾' : RTL_UI_LANGS[locale] ? '◂' : '▸'}`}
                        </UnstyledButton>

                        {notesOpen && (
                          <Box
                            mt={6}
                            p={8}
                            style={{
                              borderRadius: 6,
                              backgroundColor: 'color-mix(in srgb, var(--mantine-color-cinnabar-6) 4%, transparent)',
                              border: '1px solid var(--interline-hair)',
                            }}
                          >
                            {notesLoading && !notes ? (
                              <Box py={2}>
                                <Skeleton height={12} radius="sm" mb={4} width="80%" />
                                <Skeleton height={12} radius="sm" width="60%" />
                                <Text
                                  mt={4}
                                  style={{ fontFamily: fontKai, fontSize: 12, color: other.inkSoft[scheme] }}
                                >
                                  {m.sel_notes_loading()}
                                </Text>
                              </Box>
                            ) : notesError ? (
                              <Group gap="sm" wrap="nowrap">
                                <Text
                                  size="xs"
                                  c="var(--glass-error)"
                                  role={notesFailure?.announced ? undefined : 'alert'}
                                >
                                  {notesError}
                                </Text>
                                <UnstyledButton
                                  onClick={() => void annotate(sel.text, result)}
                                  className={overlays.link}
                                >
                                  {m.common_retry()}
                                </UnstyledButton>
                              </Group>
                            ) : (
                              <Text
                                dir="auto"
                                style={{
                                  fontFamily: fontKai,
                                  fontSize: 14,
                                  lineHeight: 1.7,
                                  color: other.inkSoft[scheme],
                                  whiteSpace: 'pre-wrap',
                                  wordBreak: 'break-word',
                                }}
                              >
                                {renderNoteAnchors(notes)}
                              </Text>
                            )}
                          </Box>
                        )}
                      </Box>
                    )}
                  </>
                )}
              </Box>
            </Paper>
          )}
        </Transition>
      )}
    </Box>
  );
}
