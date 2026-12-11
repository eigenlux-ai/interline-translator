/**
 * @module react-app/components/settings/ProviderSettings
 *
 * Manage translation engines: the built-in free MT (no key) plus any LLM
 * providers the user adds (BYO key / any openai-compatible endpoint). Edits are
 * auto-saved through onSave. API keys live in extension local storage and are
 * never logged.
 *
 * Per engine the fields read top-to-bottom: Name, Base URL, API key, Extra
 * headers, Model, then a folded Model-parameters block. The Model field is a
 * free-type + searchable combobox whose "Fetch list" button pulls the
 * provider's models via the API key (background cross-origin fetch — see
 * core/rpc/provider-models). The parameters block writes ProviderConfig.params
 * (temperature / maxOutputTokens / reasoning); every knob is unset by default
 * and an unset knob is never sent upstream.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Autocomplete,
  Badge,
  Box,
  Button,
  Card,
  Collapse,
  Group,
  Menu,
  NumberInput,
  Paper,
  PasswordInput,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { getModelsService } from '@/core/rpc/provider-models';
import { randomId } from '@/core/uid';
import { providerValidationError } from '@/react-app/error-copy';
import {
  effectiveApiKey,
  normalizeHeaders,
  providerModelsNeedKey,
  type Config,
  type LlmProviderKind,
  type ModelParams,
  type ProviderConfig,
} from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { isUnencryptedRemoteURL, isValidBaseURL } from '@/services/config/provider-endpoint';
import { getTranslationService, type ProviderValidation } from '@/services/translation/contract';
import { inferModelCapabilities } from '@/services/translation/model-capabilities';
import { AlertCircleIcon, CheckCircleIcon, CheckIcon, ChevronIcon, LockOpenIcon, PlusIcon } from '../icons';
import ConfirmAction from './ConfirmAction';
import cls from './SettingsControls.module.css';
import SettingsSection from './SettingsSection';

const ADDABLE: Array<{ kind: LlmProviderKind; label: string; defaultModel: string }> = [
  { kind: 'openai', label: 'OpenAI', defaultModel: 'gpt-4o-mini' },
  { kind: 'anthropic', label: 'Anthropic', defaultModel: 'claude-haiku-4-5' },
  { kind: 'google', label: 'Google Gemini', defaultModel: 'gemini-2.0-flash' },
  { kind: 'openrouter', label: 'OpenRouter', defaultModel: 'openai/gpt-4o-mini' },
  { kind: 'openai-compatible', label: 'OpenAI-compatible (Ollama/custom)', defaultModel: 'llama3.1' },
  { kind: 'anthropic-compatible', label: 'Anthropic-compatible (Kimi/GLM/custom)', defaultModel: 'glm-4.6' },
];

/** Placeholder hint per kind — a suggestion only; new engines start with a blank model. */
const MODEL_HINT: Record<string, string> = Object.fromEntries(ADDABLE.map((a) => [a.kind, a.defaultModel]));

/**
 * Presets whose EXAMPLE endpoint is somebody else's service rather than the
 * vendor's own: `anthropic-compatible` exists to reach Kimi / GLM / a local
 * proxy, so its real-world example is a third-party endpoint. The UI marks
 * these "Third-party service" so the example is never read as the built-in default —
 * the request fallback (`DEFAULT_BASE` in core/rpc/provider-models, and the
 * ai-sdk default when Base URL is blank) stays the OFFICIAL endpoint, so a
 * blank field never ships the user's key to a third party. Exported for the
 * endpoint-invariant test in ProviderSettings-endpoints.test.ts.
 */
export const THIRD_PARTY_KINDS: ReadonlySet<LlmProviderKind> = new Set<LlmProviderKind>(['anthropic-compatible']);

/**
 * Real-world baseURL examples for the *-compatible kinds, where a custom
 * endpoint is the point. A hint is a PLACEHOLDER, never a default: values here
 * are not used for any request. Keep the anthropic-compatible entry on a
 * clearly third-party endpoint (labeled as such in the UI — see
 * {@link THIRD_PARTY_KINDS}) and never on `https://api.anthropic.com/v1`,
 * which is what a blank Base URL already resolves to.
 */
export const BASE_URL_HINT: Record<string, string> = {
  'openai-compatible': 'http://localhost:11434/v1',
  'anthropic-compatible': 'https://api.moonshot.cn/anthropic',
};

/** "Third-party service" chip shown wherever a {@link THIRD_PARTY_KINDS} preset appears. */
function ThirdPartyBadge() {
  return (
    <Badge fz="xs" variant="light" color="sand" size="sm" style={{ flexShrink: 0 }}>
      {m.provider_third_party()}
    </Badge>
  );
}

export interface ProviderSettingsProps {
  config: Config;
  /** Resolves once stored; rejects when the write is refused. */
  onSave: (next: Config) => void | Promise<unknown>;
}

/** `{ "X-Foo": "bar" }` → "X-Foo: bar\n…" for the textarea. */
function headersToText(h?: Record<string, string>): string {
  return h
    ? Object.entries(h)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n')
    : '';
}
/** Parse "Header-Name: value" lines back to a record (undefined when empty). */
function parseHeaders(text: string): Record<string, string> | undefined {
  const lines: [string, string][] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const i = line.indexOf(':');
    if (i <= 0) continue; // skip blanks and lines without a "name: value" split
    const k = line.slice(0, i).trim();
    if (k) lines.push([k, line.slice(i + 1).trim()]);
  }
  // In line order, so the last line of a name wins whatever its spelling.
  return normalizeHeaders(lines);
}

/**
 * Write one sampling knob. An emptied field drops the key, and the last key
 * leaving drops the whole object back to `undefined` — a provider that never
 * set a knob must not carry `params: {}` into backups and cache keys.
 */
export function patchParams(
  current: ModelParams | undefined,
  key: keyof ModelParams,
  value: number | boolean | undefined
): ModelParams | undefined {
  const next: ModelParams = { ...current, [key]: value };
  for (const k of Object.keys(next) as Array<keyof ModelParams>) if (next[k] === undefined) delete next[k];
  return Object.keys(next).length ? next : undefined;
}

/** A NumberInput hands back `number | string`; '' and half-typed input mean "cleared". */
export function readNumberInput(raw: number | string): number | undefined {
  const text = (typeof raw === 'number' ? String(raw) : raw).trim();
  const n = Number(text);
  return text === '' || !Number.isFinite(n) ? undefined : n;
}

/** The reasoning Select is tri-state; '' is the untouched "model decides". */
const REASONING_VALUE = { on: true, off: false } as const;
export function readReasoning(raw: string | null): boolean | undefined {
  return raw === 'on' || raw === 'off' ? REASONING_VALUE[raw] : undefined;
}

/**
 * One-line recap shown while the params block is folded away. The reasoning
 * label is passed in already localized so this stays a pure, testable string
 * builder — and so an empty return still means "nothing set" either way.
 */
export function paramsSummary(p?: ModelParams, reasoningLabel?: string): string {
  const bits: string[] = [];
  if (p?.temperature !== undefined) bits.push(`T ${p.temperature}`);
  if (p?.maxOutputTokens !== undefined) bits.push(`${p.maxOutputTokens} tok`);
  if (p?.reasoning !== undefined) bits.push(reasoningLabel ?? String(p.reasoning));
  return bits.join(' · ');
}

/**
 * The fields whose edit invalidates a validation (what validate() proves).
 * params belong here because validate() now sends them — a result obtained
 * under a temperature the user changed mid-check proves nothing about the new one.
 */
function connFingerprint(x: ProviderConfig): string {
  return JSON.stringify([x.kind, x.baseURL, x.apiKeys, x.model, x.extraHeaders, x.params]);
}

/** The fields a validation proves: edited in a local form on a validated engine. */
type ConnFields = Pick<ProviderConfig, 'baseURL' | 'apiKeys' | 'extraHeaders' | 'model' | 'params'>;

/** Who relies on an engine. Such an engine cannot be deleted or switched off. */
export type ProviderUse = 'default' | 'subtitles';

/** The global default wins the label when an engine serves both. */
export function providerInUse(config: Config, id: string): ProviderUse | undefined {
  if (config.translate.defaultProviderId === id) return 'default';
  const subtitles = config.videoSubtitles.translation.provider;
  if (subtitles.mode === 'fixed' && subtitles.providerId === id) return 'subtitles';
  return undefined;
}

/** A refused write is reported as such, never as a validation result. */
function saveFailed(e: unknown) {
  notifications.show({
    color: 'danger',
    autoClose: false,
    icon: <AlertCircleIcon />,
    message: m.backup_save_failed({ error: e instanceof Error ? e.message : String(e) }),
  });
}

/** Validation error codes the settings surface has copy for; others read as a generic failure. */
const KNOWN_VALIDATION_CODES = new Set<string>([
  'missing-api-key',
  'missing-model',
  'timeout',
  'output-limit',
  'content-filter',
  'empty-reply',
  'busy',
]);

/**
 * What a validation result writes to a DRAFT engine. Shared by the engine card
 * and the backup page's batch, so both restore an imported engine's switch the
 * same way.
 */
export function draftValidationPatch(p: ProviderConfig, result: ProviderValidation): Partial<ProviderConfig> {
  if (!result.ok) {
    const code = result.errorCode && KNOWN_VALIDATION_CODES.has(result.errorCode) ? result.errorCode : 'failed';
    return { validationError: code };
  }
  return { draft: false, enabled: p.enableOnValidate ?? true, validationError: undefined, enableOnValidate: undefined };
}

/**
 * Settings edit only the first key (the one requests use); any further keys a
 * backup carries stay as they are. A cleared first key keeps its slot while
 * others follow, so a request still finds no key rather than another one.
 */
export function withFirstKey(keys: string[], first: string): string[] {
  const rest = keys.slice(1);
  if (first) return [first, ...rest];
  return rest.length ? ['', ...rest] : [];
}

/** The connection fingerprint, for callers outside the card. */
export function providerConnFingerprint(p: ProviderConfig): string {
  return connFingerprint(p);
}

function ProviderCard({
  p,
  inUse,
  onUpdate,
  onRemove,
}: {
  p: ProviderConfig;
  inUse: ProviderUse | undefined;
  /** Resolves once the change is stored; rejects when the write fails. */
  onUpdate: (partial: Partial<ProviderConfig>) => Promise<void>;
  onRemove: () => void | Promise<void>;
}) {
  const [models, setModels] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [lastLatency, setLastLatency] = useState<number | null>(null);
  // Drafts (need configuring) start expanded; validated engines start collapsed.
  const [open, setOpen] = useState(p.draft ?? false);
  // A validated engine keeps serving its saved connection while the user edits:
  // changes live here until "Validate and save" passes. A draft is never used
  // for translation, so its edits write through (and survive leaving the page).
  const [form, setForm] = useState<Partial<ConnFields> | null>(null);
  const view: ProviderConfig = p.draft || !form ? p : { ...p, ...form };
  const dirty = !p.draft && form !== null && connFingerprint(view) !== connFingerprint(p);
  // users never touch them, and an engine card is long enough already.
  const [paramsOpen, setParamsOpen] = useState(() => paramsSummary(p.params) !== '');
  // "Reasoning on" is self-contained in the collapsed chip; a bare "On" is not.
  const summary = paramsSummary(
    view.params,
    view.params?.reasoning === undefined
      ? undefined
      : `${m.provider_param_reasoning()} ${view.params.reasoning ? m.provider_param_reasoning_on() : m.provider_param_reasoning_off()}`
  );
  // The headers textarea is edited as raw text; config gets the parsed record.
  const [headerText, setHeaderText] = useState(() => headersToText(p.extraHeaders));
  // Render-phase adjustment (the React "state from props" pattern): while
  // typing HERE, the shown record always equals the parse of the local text —
  // so a parsed-form mismatch can only be an EXTERNAL change (backup import,
  // another surface, discarding the form). Adopt it; otherwise the stale text
  // would overwrite it on the next keystroke.
  const [seenHeaders, setSeenHeaders] = useState(() => headersToText(p.extraHeaders));
  const externalHeaders = headersToText(view.extraHeaders);
  if (externalHeaders !== seenHeaders) {
    setSeenHeaders(externalHeaders);
    if (externalHeaders !== headersToText(parseHeaders(headerText))) setHeaderText(externalHeaders);
  }
  const baseURLError = !!view.baseURL && !isValidBaseURL(view.baseURL);
  const unencrypted = !!view.baseURL && isUnencryptedRemoteURL(view.baseURL);
  /** Latest shown connection for async validate() to re-check against (its `view` goes stale). */
  const latestConn = useRef(view);
  const mounted = useRef(false);
  useEffect(() => {
    latestConn.current = view;
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // OpenRouter's /models is public and Ollama is local → no key needed to list.
  const fetchNeedsKey = providerModelsNeedKey(view.kind) && !effectiveApiKey(view);

  /** Drop the form edits, including raw header text that never parsed. */
  const discard = () => {
    setForm(null);
    setHeaderText(headersToText(p.extraHeaders));
  };

  // Leaving the Engines page unmounts the card: unsaved form edits are gone,
  // so say so instead of dropping them silently.
  const unsaved = useRef<string | null>(null);
  useEffect(() => {
    unsaved.current = dirty ? (p.label ?? p.id) : null;
  });
  useEffect(
    () => () => {
      if (unsaved.current) {
        notifications.show({ color: 'sand', message: m.provider_edits_discarded({ name: unsaved.current }) });
      }
    },
    []
  );

  // A draft's edit is stored at once and clears a stale validation failure; a
  // validated engine's edit stays in the form until validation passes.
  const editConn = (partial: Partial<ConnFields>) => {
    if (p.draft) void onUpdate({ ...partial, validationError: undefined }).catch(saveFailed);
    else setForm((current) => ({ ...current, ...partial }));
  };

  // Keep the current value in the option list so it always shows as selected.
  const modelOptions = useMemo(
    () => Array.from(new Set([...(view.model ? [view.model] : []), ...models])),
    [view.model, models]
  );

  async function fetchModels() {
    if (baseURLError) return;
    setLoading(true);
    try {
      // The same connection Validate would check: the form's address, key and
      // headers, never a saved gateway credential sent to a new address.
      const list = await getModelsService().list({
        kind: view.kind as LlmProviderKind,
        baseURL: view.baseURL,
        apiKey: view.apiKeys[0],
        extraHeaders: view.extraHeaders,
      });
      setModels(list);
      notifications.show(
        list.length
          ? { color: 'cinnabar', icon: <CheckCircleIcon />, message: m.provider_models_loaded({ count: list.length }) }
          : { color: 'sand', message: m.provider_models_empty() }
      );
    } catch (e) {
      notifications.show({
        color: 'danger',
        autoClose: false,
        icon: <AlertCircleIcon />,
        title: m.provider_models_failed(),
        message: e instanceof Error ? e.message : String(e),
      });
    } finally {
      setLoading(false);
    }
  }

  /**
   * Three cases. A draft: a pass makes it usable (switch per enableOnValidate),
   * a failure is recorded on it. A validated engine with form edits: a pass
   * stores the edits, a failure leaves the saved connection serving. A
   * validated engine without edits: a re-check that writes nothing.
   */
  async function validate() {
    if (baseURLError) return;
    const target = view;
    const mode = p.draft ? 'draft' : dirty ? 'edit' : 'recheck';
    const snapshot = connFingerprint(target);
    setValidating(true);
    const start = performance.now();
    const failed = (message: string) =>
      notifications.show({
        color: 'danger',
        autoClose: false,
        icon: <AlertCircleIcon />,
        title: m.provider_validate_failed(),
        message,
      });
    try {
      const res = await getTranslationService().validateProvider(target);
      if (!mounted.current) return;
      // The user edited the connection while we validated — the result
      // proves the OLD config; recording it on the new one would lie.
      if (connFingerprint(latestConn.current) !== snapshot) {
        notifications.show({ color: 'sand', message: m.provider_conn_changed() });
        return;
      }
      const latency = Math.round(performance.now() - start);
      if (!res.ok) {
        // A check that never ran is not a verdict: record nothing.
        if (res.errorCode === 'busy') {
          notifications.show({ color: 'sand', message: providerValidationError(res) });
          return;
        }
        if (mode === 'draft') await onUpdate(draftValidationPatch(p, res)).catch(saveFailed);
        failed(providerValidationError(res));
        return;
      }
      // A refused write is not a failed validation: say it was not saved, and
      // keep the form for another try.
      try {
        if (mode === 'draft') await onUpdate(draftValidationPatch(p, res));
        else if (mode === 'edit') await onUpdate({ ...form, validationError: undefined });
      } catch (e) {
        if (mounted.current) saveFailed(e);
        return;
      }
      if (!mounted.current) return;
      // Clear only the submitted edits: typing during the write makes a newer
      // form that still needs its own validation.
      if (mode === 'edit')
        setForm((current) => (current && connFingerprint({ ...p, ...current }) === snapshot ? null : current));
      setLastLatency(latency);
      notifications.show({
        color: 'cinnabar',
        icon: <CheckCircleIcon />,
        message: res.sample
          ? `${m.provider_validate_passed_sample({ sample: res.sample })} (${latency}ms)`
          : `${m.provider_validate_passed()} (${latency}ms)`,
      });
    } catch (e) {
      if (mounted.current) failed(e instanceof Error ? e.message : String(e));
    } finally {
      if (mounted.current) setValidating(false);
    }
  }

  // An engine in use can be switched ON (an old config may hold a disabled
  // default) but never OFF, and never deleted.
  const inUseLabel =
    inUse === 'default' ? m.provider_in_use_default() : inUse === 'subtitles' ? m.provider_in_use_subtitles() : '';
  const switchName = m.provider_enable_aria({ name: p.label || p.id });
  const switchLocked = !!inUse && p.enabled;

  if (p.kind === 'google-mt') {
    return (
      <Card
        withBorder
        radius={12}
        p={{ base: 16, sm: 24 }}
        style={{ backgroundColor: 'var(--mantine-color-default)', boxShadow: 'none' }}
      >
        <Stack gap="sm">
          <Group justify="space-between">
            <Group gap="xs">
              <Text fw={600}>{p.label ?? p.id}</Text>
              <Text size="xs" c="dimmed" ff="monospace">
                {p.kind}
              </Text>
            </Group>
            <Tooltip
              events={{ hover: true, focus: true, touch: true }}
              label={inUseLabel}
              disabled={!switchLocked}
              withArrow
            >
              <Box
                role={switchLocked ? 'group' : undefined}
                aria-label={switchLocked ? switchName : undefined}
                tabIndex={switchLocked ? 0 : undefined}
              >
                <Switch
                  size="sm"
                  checked={p.enabled}
                  disabled={switchLocked}
                  onChange={(e) => void onUpdate({ enabled: e.currentTarget.checked }).catch(saveFailed)}
                  aria-label={switchName}
                />
              </Box>
            </Tooltip>
          </Group>
          <Text size="xs" c="dimmed">
            {m.provider_free_desc()}
          </Text>
        </Stack>
      </Card>
    );
  }

  return (
    <Card
      withBorder
      radius={12}
      p={{ base: 16, sm: 24 }}
      style={{ backgroundColor: 'var(--mantine-color-default)', boxShadow: 'none' }}
    >
      <Stack gap="sm">
        <Group justify="space-between" wrap="nowrap">
          <UnstyledButton
            className={cls.disclosure}
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            style={{ flex: 1, minWidth: 0 }}
          >
            <Group gap="xs" wrap="wrap">
              <ChevronIcon className={cls.chevron} width={12} height={12} />
              <Text fw={600} truncate>
                {p.label ?? p.id}
              </Text>
              <Text size="xs" c="dimmed" ff="monospace" style={{ overflowWrap: 'anywhere' }}>
                {p.kind}
              </Text>
              {THIRD_PARTY_KINDS.has(p.kind) && <ThirdPartyBadge />}
              {inferModelCapabilities(p.kind, p.model).reasoning === 'mandatory' && (
                <Badge fz="xs" variant="light" color="cinnabar" size="sm" style={{ flexShrink: 0 }}>
                  {m.provider_reasoning_required()}
                </Badge>
              )}
              <Badge fz="xs" variant="light" color={p.draft ? 'sand' : 'gray'} size="sm" style={{ flexShrink: 0 }}>
                {p.draft ? m.provider_badge_draft() : m.provider_badge_validated()}
              </Badge>
              {!open && p.model.trim() && (
                <Text size="xs" c="dimmed" truncate>
                  {p.model}
                </Text>
              )}
            </Group>
          </UnstyledButton>
          <Group gap="xs" wrap="nowrap">
            {/* Can't enable an unvalidated engine, nor switch off one in use. Box
                wrapper lets the tooltip show over the disabled switch (which
                itself swallows pointer events). */}
            <Tooltip
              events={{ hover: true, focus: true, touch: true }}
              label={p.draft ? m.provider_enable_after_validate() : inUseLabel}
              disabled={!p.draft && !switchLocked}
              withArrow
            >
              <Box
                role={p.draft || switchLocked ? 'group' : undefined}
                aria-label={p.draft || switchLocked ? switchName : undefined}
                tabIndex={p.draft || switchLocked ? 0 : undefined}
              >
                <Switch
                  size="sm"
                  checked={p.enabled}
                  disabled={p.draft || switchLocked}
                  onChange={(e) => void onUpdate({ enabled: e.currentTarget.checked }).catch(saveFailed)}
                  aria-label={switchName}
                />
              </Box>
            </Tooltip>
            {/* In use: settings name the replacement first. A draft holds nothing
                of value — delete freely. A validated engine carries a working
                key: one mis-click must not eat it. */}
            {inUse ? (
              <Tooltip events={{ hover: true, focus: true, touch: true }} label={inUseLabel} withArrow>
                <Box role="group" tabIndex={0} aria-label={m.provider_remove()}>
                  <Button size="compact-sm" variant="subtle" color="danger" disabled>
                    {m.provider_remove()}
                  </Button>
                </Box>
              </Tooltip>
            ) : p.draft ? (
              <Button size="compact-sm" variant="subtle" color="danger" onClick={onRemove}>
                {m.provider_remove()}
              </Button>
            ) : (
              <ConfirmAction
                size="compact-sm"
                label={m.provider_remove()}
                message={m.provider_remove_confirm_text()}
                confirmLabel={m.provider_remove_confirm()}
                onConfirm={onRemove}
              />
            )}
          </Group>
        </Group>

        <Collapse expanded={open}>
          <Stack gap="sm" pt={4}>
            <TextInput
              label={m.provider_name()}
              size="xs"
              value={p.label ?? ''}
              onChange={(e) => void onUpdate({ label: e.currentTarget.value }).catch(saveFailed)}
            />
            <TextInput
              label={m.provider_base_url()}
              size="xs"
              placeholder={BASE_URL_HINT[p.kind] ?? m.provider_base_url_default()}
              // The placeholder is a third-party EXAMPLE for these kinds — say
              // so, and say where a blank field actually goes.
              description={THIRD_PARTY_KINDS.has(p.kind) ? m.provider_base_url_third_party_desc() : undefined}
              value={view.baseURL ?? ''}
              error={baseURLError ? m.provider_base_url_invalid() : undefined}
              leftSection={
                unencrypted ? (
                  <Tooltip
                    events={{ hover: true, focus: true, touch: true }}
                    label={m.provider_base_url_unencrypted()}
                    withArrow
                  >
                    <Box
                      component="span"
                      tabIndex={0}
                      role="img"
                      aria-label={m.provider_base_url_unencrypted()}
                      c="sand"
                      style={{ display: 'inline-flex' }}
                    >
                      <LockOpenIcon width={14} height={14} />
                    </Box>
                  </Tooltip>
                ) : undefined
              }
              leftSectionPointerEvents="auto"
              onChange={(e) => editConn({ baseURL: e.currentTarget.value || undefined })}
            />
            <PasswordInput
              label={m.provider_api_key()}
              size="xs"
              placeholder="sk-…"
              value={view.apiKeys[0] ?? ''}
              onChange={(e) => editConn({ apiKeys: withFirstKey(view.apiKeys, e.currentTarget.value) })}
            />
            <Textarea
              label={m.provider_headers()}
              description={m.provider_headers_desc()}
              size="xs"
              autosize
              minRows={2}
              maxRows={5}
              placeholder="X-Org-Id: abc123"
              value={headerText}
              onChange={(e) => {
                const text = e.currentTarget.value;
                setHeaderText(text);
                editConn({ extraHeaders: parseHeaders(text) });
              }}
            />
            <Stack gap={8}>
              <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
                <Text size="sm" fw={500}>
                  {m.provider_model()}
                </Text>
                <Tooltip
                  events={{ hover: true, focus: true, touch: true }}
                  label={m.provider_fill_key_first()}
                  disabled={!fetchNeedsKey}
                  withArrow
                >
                  {/* data-disabled (not `disabled`) keeps pointer events so the tooltip still shows */}
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    loading={loading}
                    disabled={baseURLError}
                    data-disabled={fetchNeedsKey || undefined}
                    aria-disabled={fetchNeedsKey || undefined}
                    onClick={(e) => {
                      if (fetchNeedsKey) {
                        e.preventDefault();
                        return;
                      }
                      void fetchModels();
                    }}
                  >
                    {m.provider_fetch_models()}
                  </Button>
                </Tooltip>
              </Group>
              <Autocomplete
                size="xs"
                placeholder={MODEL_HINT[p.kind] ?? m.provider_model_placeholder()}
                aria-label={m.provider_model()}
                data={modelOptions}
                value={view.model}
                onChange={(val) => editConn({ model: val })}
              />
            </Stack>

            {/* Sampling knobs. Folded by default and unset by default — an
                omitted knob is never sent, so this block changes nothing until
                the user deliberately fills a field. */}
            <Stack gap={8}>
              <UnstyledButton
                className={cls.disclosure}
                onClick={() => setParamsOpen((o) => !o)}
                aria-expanded={paramsOpen}
              >
                <Group gap={8} wrap="nowrap">
                  <ChevronIcon className={cls.chevron} width={12} height={12} />
                  <Text size="sm" fw={500}>
                    {m.provider_params()}
                  </Text>
                  {!paramsOpen && summary && (
                    <Text size="xs" c="dimmed" truncate>
                      {summary}
                    </Text>
                  )}
                </Group>
              </UnstyledButton>
              <Collapse expanded={paramsOpen}>
                <Stack gap="xs" pt={4}>
                  <Text size="xs" c="dimmed">
                    {m.provider_params_desc()}
                  </Text>
                  <Group grow align="flex-start" gap="xs">
                    <NumberInput
                      label={m.provider_param_temperature()}
                      size="xs"
                      min={0}
                      max={2}
                      step={0.1}
                      decimalScale={2}
                      placeholder={m.provider_param_unset()}
                      value={view.params?.temperature ?? ''}
                      onChange={(v) =>
                        editConn({ params: patchParams(view.params, 'temperature', readNumberInput(v)) })
                      }
                    />
                    <NumberInput
                      label={m.provider_param_max_tokens()}
                      size="xs"
                      min={1}
                      step={256}
                      allowDecimal={false}
                      placeholder={m.provider_param_unset()}
                      value={view.params?.maxOutputTokens ?? ''}
                      onChange={(v) =>
                        editConn({ params: patchParams(view.params, 'maxOutputTokens', readNumberInput(v)) })
                      }
                    />
                    <Select
                      label={m.provider_param_reasoning()}
                      size="xs"
                      allowDeselect={false}
                      data={[
                        { value: '', label: m.provider_param_unset() },
                        { value: 'on', label: m.provider_param_reasoning_on() },
                        { value: 'off', label: m.provider_param_reasoning_off() },
                      ]}
                      value={view.params?.reasoning === undefined ? '' : view.params.reasoning ? 'on' : 'off'}
                      onChange={(v) => editConn({ params: patchParams(view.params, 'reasoning', readReasoning(v)) })}
                    />
                  </Group>
                  <Text size="xs" c="dimmed">
                    {m.provider_param_max_tokens_desc()}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {m.provider_param_reasoning_desc()}
                  </Text>
                  {inferModelCapabilities(view.kind, view.model).reasoning === 'mandatory' && (
                    <Text size="xs" c="cinnabar" fw={500}>
                      {m.provider_reasoning_required_desc()}
                    </Text>
                  )}
                  {inferModelCapabilities(view.kind, view.model).fixedTemperature && (
                    <Text size="xs" c="dimmed">
                      {m.provider_temperature_fixed_desc()}
                    </Text>
                  )}
                </Stack>
              </Collapse>
            </Stack>

            {/* Validation gate: a draft engine must pass a live check before it
                can be enabled; a validated engine's edits are stored only once
                they pass; an unedited validated engine can be re-checked. */}
            {p.draft ? (
              <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                <Text size="xs" c={p.validationError ? 'danger' : 'dimmed'}>
                  {p.validationError
                    ? `${m.provider_validate_failed()}: ${providerValidationError({
                        ok: false,
                        errorCode: KNOWN_VALIDATION_CODES.has(p.validationError)
                          ? (p.validationError as ProviderValidation['errorCode'])
                          : undefined,
                      })}`
                    : p.model.trim()
                      ? m.provider_validate_hint_ready()
                      : m.provider_validate_hint_model()}
                </Text>
                <Button
                  size="xs"
                  variant="light"
                  loading={validating}
                  disabled={!p.model.trim() || baseURLError}
                  onClick={validate}
                >
                  {m.provider_validate()}
                </Button>
              </Group>
            ) : dirty ? (
              <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                <Text size="xs" c="dimmed">
                  {m.provider_edit_pending()}
                </Text>
                <Group gap="xs" wrap="nowrap">
                  <Button size="compact-sm" variant="subtle" disabled={validating} onClick={discard}>
                    {m.provider_discard_changes()}
                  </Button>
                  <Button
                    size="xs"
                    variant="light"
                    loading={validating}
                    disabled={!view.model.trim() || baseURLError}
                    onClick={validate}
                  >
                    {m.provider_validate_and_save()}
                  </Button>
                </Group>
              </Group>
            ) : (
              <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
                <Group gap={8} align="center" c="cinnabar">
                  <CheckIcon width={14} height={14} />
                  <Text size="xs" c="dimmed">
                    {m.provider_validated_usable()}
                  </Text>
                  {lastLatency !== null && (
                    <Badge
                      fz="xs"
                      size="sm"
                      variant="light"
                      color="teal"
                      c="light-dark(var(--mantine-color-teal-9), var(--mantine-color-teal-2))"
                    >
                      {lastLatency}ms
                    </Badge>
                  )}
                </Group>
                <Button size="compact-sm" variant="subtle" loading={validating} onClick={validate}>
                  {m.provider_revalidate()}
                </Button>
              </Group>
            )}
          </Stack>
        </Collapse>
      </Stack>
    </Card>
  );
}

export default function ProviderSettings({ config, onSave }: ProviderSettingsProps) {
  // Async card callbacks must apply their patch to the latest configuration,
  // including changes made to other engines while validation was in flight.
  const latest = useRef({ config, onSave });
  useEffect(() => {
    latest.current = { config, onSave };
  });
  const save = async (change: (current: Config) => Config): Promise<void> => {
    const next = change(latest.current.config);
    if (next === latest.current.config) return;
    latest.current.config = next;
    await latest.current.onSave(next);
  };
  /**
   * An engine in use (global default, pinned subtitle engine) is never switched
   * off or turned back into a draft here, whatever the caller sends; switching
   * it on stays allowed. The UI disables those controls; this is the backstop.
   */
  const update = (id: string, partial: Partial<ProviderConfig>) =>
    save((current) => {
      const target = current.providers.find((p) => p.id === id);
      if (!target) return current;
      if (providerInUse(current, id)) {
        if (partial.enabled === false && target.enabled) return current;
        if (partial.draft === true && !target.draft) return current;
      }
      // Clearing every custom header: start a new cache generation, so the
      // engine never lands on header-less keys written while headers applied.
      const clearsHeaders =
        'extraHeaders' in partial && !partial.extraHeaders && Object.keys(target.extraHeaders ?? {}).length > 0;
      const patch = clearsHeaders ? { ...partial, cacheGeneration: randomId() } : partial;
      return { ...current, providers: current.providers.map((p) => (p.id === id ? { ...p, ...patch } : p)) };
    });

  const remove = (id: string) =>
    save((current) =>
      providerInUse(current, id) ? current : { ...current, providers: current.providers.filter((p) => p.id !== id) }
    ).catch(saveFailed);

  const add = (kind: LlmProviderKind, label: string) => {
    const provider: ProviderConfig = {
      id: `${kind}-${randomId()}`,
      kind,
      label,
      apiKeys: [],
      model: '', // no default — the user fills it in (Fetch list / type)
      enabled: false, // can't be switched on until "Validate" passes
      draft: true,
      ...(kind === 'openai-compatible' ? { baseURL: 'http://localhost:11434/v1' } : {}),
    };
    void save((current) => ({ ...current, providers: [...current.providers, provider] })).catch(saveFailed);
  };

  const addMenu = (
    <Menu position="bottom-end">
      <Menu.Target>
        <Button size="xs" variant="light">
          {m.provider_add()}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {ADDABLE.map((a) => (
          <Menu.Item
            key={a.kind}
            onClick={() => add(a.kind, a.label)}
            rightSection={THIRD_PARTY_KINDS.has(a.kind) ? <ThirdPartyBadge /> : undefined}
          >
            {a.label}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
  const customCount = config.providers.filter((p) => p.kind !== 'google-mt').length;

  return (
    <SettingsSection title={m.provider_section_title()} description={m.provider_section_desc()} action={addMenu}>
      <Stack gap={24}>
        {customCount === 0 && (
          <Paper p={{ base: 16, sm: 24 }} radius={12} withBorder>
            <Stack gap="xs">
              <Group gap={8} align="center">
                <Text size="sm" fw={500}>
                  {m.provider_add()} · {m.provider_quick_add()}
                </Text>
              </Group>
              <Text size="xs" c="dimmed">
                {m.provider_quick_add_desc()}
              </Text>
              <Group gap="xs" wrap="wrap">
                {ADDABLE.map((a) => (
                  <Button
                    key={a.kind}
                    size="xs"
                    variant="default"
                    leftSection={<PlusIcon width={12} height={12} />}
                    styles={{
                      root: { height: 'auto', minHeight: 30, maxWidth: '100%', paddingBlock: 6 },
                      inner: { minWidth: 0 },
                      label: { whiteSpace: 'normal', flexWrap: 'wrap', gap: 6, textAlign: 'start' },
                      section: { flexShrink: 0 },
                    }}
                    onClick={() => add(a.kind, a.label)}
                  >
                    {a.label}
                    {THIRD_PARTY_KINDS.has(a.kind) && <ThirdPartyBadge />}
                  </Button>
                ))}
              </Group>
            </Stack>
          </Paper>
        )}

        {config.providers.map((p) => (
          <ProviderCard
            key={p.id}
            p={p}
            inUse={providerInUse(config, p.id)}
            onUpdate={(partial) => update(p.id, partial)}
            onRemove={() => remove(p.id)}
          />
        ))}
      </Stack>
    </SettingsSection>
  );
}
