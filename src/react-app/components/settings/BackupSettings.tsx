/**
 * @module react-app/components/settings/BackupSettings
 *
 * Export / import / reset the whole config (JSON). Import validates through the
 * same Zod schema + migration chain, so an old or hand-edited file is upgraded
 * or rejected cleanly — and its engines land as DRAFTS, because a file saying
 * `enabled: true` is no evidence that the key still works on this machine.
 *
 * Export leaves API keys and custom headers OUT by default (see {@link exportableConfig}): a
 * downloaded file is exactly the kind of artifact that ends up in a chat log or
 * a sync folder, and the imported engine is a draft that needs re-validation
 * anyway. Carrying secrets along is an explicit, confirmed escape hatch for
 * users moving machines on purpose.
 *
 * Import replaces the whole config and never merges local credentials into the
 * file's engines: ids alone could send a key to an address the file chose. An
 * import that would erase saved credentials is confirmed first.
 */

import { useEffect, useId, useRef, useState } from 'react';
import { Alert, Badge, Button, Group, Modal, Paper, Popover, Stack, Text } from '@mantine/core';
import { sendMessage } from '@/core/messaging';
import { randomId } from '@/core/uid';
import { AlertCircleIcon, ArchiveIcon, CheckCircleIcon } from '@/react-app/components/icons';
import { effectiveApiKey, providerRunNeedsKey, type Config, type ProviderConfig } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { migrate } from '@/services/config/migrations/v001';
import { isUnencryptedRemoteURL, withoutQuery } from '@/services/config/provider-endpoint';
import { configSchema, defaultConfig } from '@/services/config/schema';
import { getTranslationService } from '@/services/translation/contract';
import CachePolicyConfirmation, { needsCachePreview, type PendingCacheDeletion } from './CachePolicyConfirmation';
import { draftValidationPatch, providerConnFingerprint } from './ProviderSettings';
import cls from './SettingsControls.module.css';
import SettingsSection from './SettingsSection';

export interface BackupSettingsProps {
  config: Config;
  onSave: (next: Config) => void | Promise<void>;
  /** Opens the engine settings, where each imported draft can be validated. */
  onOpenProviders?: () => void;
}

/**
 * An imported engine has never been checked HERE: the key may be revoked, the
 * endpoint unreachable, the file someone else's. Put every gated engine back to
 * draft — exactly what editing a connection field does — so it stays listed
 * (keys and all) but is out of translation until Validate passes. `google-mt`
 * is keyless and has no validate gate, so drafting it would strand the one
 * engine that always works.
 */
export function draftImportedProviders(config: Config): Config {
  return {
    ...config,
    providers: config.providers.map((p) =>
      p.kind === 'google-mt'
        ? p
        : {
            ...p,
            draft: true,
            enabled: false,
            validationError: undefined,
            // The switch to restore once validation passes: the backup's own
            // state, or, for an engine that was already a draft there, its
            // recorded intent (a fresh draft turns on when validated).
            enableOnValidate: p.draft ? (p.enableOnValidate ?? true) : p.enabled,
          }
    ),
  };
}

/**
 * Versions before 1.3 cached LLM output without the engine's custom headers,
 * and a default export strips headers. An imported engine that arrives without
 * headers must therefore not land on header-less cache keys its local twin
 * filled while it had headers: unless the file or a header-less local twin
 * carries a cache generation, it gets a new one.
 */
export function carryCacheGenerations(imported: Config, local: Config): Config {
  const byId = new Map(local.providers.map((p) => [p.id, p]));
  return {
    ...imported,
    providers: imported.providers.map((p) => {
      if (p.kind === 'google-mt' || Object.keys(p.extraHeaders ?? {}).length || p.cacheGeneration) return p;
      // A header-less file without a generation may be an older default
      // export of an engine that had headers. Nothing local proves its
      // header-less keys are clean (the local twin may since have changed
      // address, or be gone), so it starts a new generation, unless the local
      // twin already has one and no headers.
      const mine = byId.get(p.id);
      const reuse = mine && !Object.keys(mine.extraHeaders ?? {}).length ? mine.cacheGeneration : undefined;
      // `||`: an empty generation means none, as the fingerprint reads it.
      return { ...p, cacheGeneration: reuse || randomId() };
    }),
  };
}

/**
 * The payload written to `interline-config.json`. Omit all custom headers as
 * well as API keys, and address query strings: gateways can put credentials
 * in arbitrary header names or query parameters.
 * Other settings may still contain private data. The confirmed credential
 * export preserves the complete configuration for moving between devices.
 */
export function exportableConfig(config: Config, includeApiKeys = false): Config {
  if (includeApiKeys) return config;
  return {
    ...config,
    providers: config.providers.map((p) => {
      const provider = { ...p, apiKeys: [] };
      // Stripping headers makes a header-less engine of the file: like clearing
      // them in settings, it must not reuse cache written while they applied.
      if (Object.keys(p.extraHeaders ?? {}).length) provider.cacheGeneration = randomId();
      delete provider.extraHeaders;
      // A gateway may take its credential as a query parameter.
      if (provider.baseURL) provider.baseURL = withoutQuery(provider.baseURL);
      return provider;
    }),
  };
}

/** Everything on an engine that a default export strips as a possible credential. */
function savedCredentials(p: ProviderConfig): string[] {
  const query = /^[^?#]*\?([^#]+)/.exec(p.baseURL ?? '')?.[1];
  return [
    ...p.apiKeys.filter((key) => key.trim()).map((key) => `key:${key}`),
    ...Object.entries(p.extraHeaders ?? {}).map(([name, value]) => `header:${name.toLowerCase()}:${value}`),
    ...(query ? [`query:${query}`] : []),
  ];
}

/** Local engines whose saved credentials no single imported engine fully carries. */
function enginesLosingCredentials(local: Config, imported: Config): ProviderConfig[] {
  const carried = imported.providers.map((p) => new Set(savedCredentials(p)));
  return local.providers.filter((p) => {
    const saved = savedCredentials(p);
    return saved.length > 0 && !carried.some((set) => saved.every((credential) => set.has(credential)));
  });
}

export default function BackupSettings({ config, onSave, onOpenProviders }: BackupSettingsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const exportWarningId = useId();
  const resetWarningId = useId();
  const importWarningId = useId();
  /** The newest config, for async work (import inspection, validation batches). */
  const latestConfig = useRef(config);
  useEffect(() => {
    latestConfig.current = config;
  });
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [parsedPreview, setParsedPreview] = useState<{
    providers: number;
    rules: number;
    glossary: number;
    config: Config;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Open state of the "export WITH keys" confirmation popover. */
  const [confirmingExportKeys, setConfirmingExportKeys] = useState(false);
  /** Open state of the confirmation for an import that erases credentials. */
  const [confirmingImport, setConfirmingImport] = useState(false);
  const losing = parsedPreview ? enginesLosingCredentials(config, parsedPreview.config) : [];
  const confirmingLoss = confirmingImport && losing.length > 0;
  const savingRef = useRef(false);
  const inspection = useRef(0);

  const download = (payload: Config) => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'interline-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  /** Default export omits API keys and custom headers. */
  const exportConfig = () => download(exportableConfig(config));
  /** The confirmed escape hatch: keys in plaintext, after the user opts in. */
  const exportConfigWithKeys = () => {
    if (!confirmingExportKeys) return;
    setConfirmingExportKeys(false);
    download(exportableConfig(config, true));
  };

  const inspectConfig = async (file: File) => {
    if (savingRef.current) return;
    const id = ++inspection.current;
    setParsedPreview(null);
    setConfirmingImport(false);
    setStatus(null);
    try {
      const text = await file.text();
      if (id !== inspection.current || savingRef.current) return;
      const raw = JSON.parse(text);
      const migrated = migrate(raw as Record<string, unknown>);
      const parsed = configSchema.parse(migrated);
      setParsedPreview({
        providers: parsed.providers.length,
        rules: parsed.siteControl.rules.length,
        glossary: parsed.glossary.length,
        config: draftImportedProviders(carryCacheGenerations(parsed, latestConfig.current)),
      });
      setStatus(null);
    } catch (e) {
      if (id !== inspection.current) return;
      setParsedPreview(null);
      setStatus({ ok: false, msg: m.backup_import_failed({ error: e instanceof Error ? e.message : String(e) }) });
    }
  };

  const [confirmingReset, setConfirmingReset] = useState(false);
  /** Engines the last import turned into drafts; the notice follows them live. */
  const [importedDrafts, setImportedDrafts] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [confirmingHttp, setConfirmingHttp] = useState(false);
  const [checked, setChecked] = useState<{ passed: number; failed: number } | null>(null);
  // A batch belongs to one import on a mounted page: leaving the page, a new
  // import or a reset retires it, so it never writes a stale whole config.
  const batch = useRef(0);
  useEffect(() => () => void batch.current++, []);
  const pendingDrafts = config.providers.filter((p) => p.draft && importedDrafts.includes(p.id));
  // A default export carries no keys, so only engines that came with what a
  // check needs are offered "validate now"; the rest need the engine page.
  const checkable = pendingDrafts.filter((p) => p.model.trim() && (effectiveApiKey(p) || !providerRunNeedsKey(p.kind)));
  // Show only origins. Even the path or query of a gateway URL may contain credentials.
  const httpOrigins = [
    ...new Set(
      checkable.flatMap(({ baseURL }) => (baseURL && isUnencryptedRemoteURL(baseURL) ? [new URL(baseURL).origin] : []))
    ),
  ];

  /** Validate the checkable drafts one by one; each result merges into the latest config. */
  const validateImported = async () => {
    setConfirmingHttp(false);
    const run = ++batch.current;
    setChecking(true);
    setChecked(null);
    setStatus(null);
    let passed = 0;
    let failed = 0;
    for (const p of checkable) {
      if (run !== batch.current) return;
      const fingerprint = providerConnFingerprint(p);
      // Provider failures come back as `{ ok: false }`; a rejection means the
      // check itself never ran, so it says nothing about the engine.
      const result = await getTranslationService()
        .validateProvider(p)
        .catch((e: unknown) => (e instanceof Error ? e : new Error(String(e))));
      if (run !== batch.current) return;
      // The call failed, or the check never reached the engine (queue busy):
      // nothing is known about this engine, so stop and change nothing.
      if (result instanceof Error || result.errorCode === 'busy') {
        setStatus({ ok: false, msg: m.backup_drafts_check_interrupted() });
        break;
      }
      const current = latestConfig.current;
      const now = current.providers.find((x) => x.id === p.id);
      // Edited, deleted or validated elsewhere meanwhile: this result is stale.
      if (!now?.draft || providerConnFingerprint(now) !== fingerprint) continue;
      const next = {
        ...current,
        providers: current.providers.map((x) => (x.id === p.id ? { ...x, ...draftValidationPatch(x, result) } : x)),
      };
      try {
        await onSave(next);
      } catch (e) {
        // Not a validation result: stop, and say the configuration was not saved.
        setStatus({ ok: false, msg: m.backup_save_failed({ error: e instanceof Error ? e.message : String(e) }) });
        break;
      }
      latestConfig.current = next;
      if (result.ok) passed++;
      else failed++;
    }
    if (run !== batch.current) return;
    setChecked({ passed, failed });
    setChecking(false);
  };

  const [pending, setPending] = useState<PendingCacheDeletion | null>(null);
  /** `acceptedLoss`: ids of the engines whose credentials the user agreed to erase. */
  const persist = async (next: Config, importing: boolean, acceptedLoss: string[] = [], confirmed = false) => {
    if (savingRef.current) return;
    // Settings can change while the cache prompt is open or its count loads, so
    // this runs against the newest config on entry and again right before saving.
    const needsLossConfirmation = () =>
      importing && enginesLosingCredentials(latestConfig.current, next).some((p) => !acceptedLoss.includes(p.id));
    if (needsLossConfirmation()) return setConfirmingImport(true);
    savingRef.current = true;
    inspection.current++; // reset/import invalidates any older file read
    batch.current++; // and any validation batch of the previous import
    setConfirmingHttp(false);
    setChecking(false);
    setSaving(true);
    setStatus(null);
    try {
      if (!confirmed && needsCachePreview(config.cache, next.cache)) {
        const count = await sendMessage('previewCachePolicy', next.cache);
        if (count > 0) {
          setConfirmingReset(false);
          setConfirmingImport(false);
          return setPending({
            enabled: next.cache.enabled,
            count,
            onConfirm: () => void persist(next, importing, acceptedLoss, true),
          });
        }
        if (needsLossConfirmation()) return setConfirmingImport(true);
      }
      await onSave(next);
      setParsedPreview(null);
      setConfirmingImport(false);
      setConfirmingReset(false);
      setChecked(null);
      setImportedDrafts(importing ? next.providers.filter((p) => p.draft).map((p) => p.id) : []);
      setStatus({ ok: true, msg: importing ? m.backup_imported() : m.backup_reset_done() });
    } catch (e) {
      setStatus({ ok: false, msg: m.backup_save_failed({ error: e instanceof Error ? e.message : String(e) }) });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };
  const applyImport = (acceptedLoss: string[] = []) => {
    if (parsedPreview) void persist(parsedPreview.config, true, acceptedLoss);
  };
  const reset = () => {
    void persist(defaultConfig(), false);
  };

  return (
    <SettingsSection title={m.backup_section_title()} description={m.backup_section_desc()}>
      <Stack gap="md">
        {/* Export & Actions bar */}
        <Group justify="space-between" align="center">
          <Group gap="xs">
            <Button variant="light" onClick={exportConfig}>
              {m.backup_export()}
            </Button>
            {/* The one path that writes keys into the file — behind an explicit
                confirmation that says so in plain words, same Popover-confirm
                pattern as Restore defaults below. */}
            <Popover
              trapFocus
              returnFocus
              opened={confirmingExportKeys}
              onChange={setConfirmingExportKeys}
              closeOnEscape={!saving}
              closeOnClickOutside={!saving}
              withArrow
              position="bottom-start"
              shadow="md"
            >
              <Popover.Target>
                <Button
                  variant="subtle"
                  size="sm"
                  disabled={saving}
                  onClick={(event) => {
                    event.currentTarget.focus();
                    setConfirmingExportKeys((open) => !open);
                  }}
                >
                  {m.backup_export_keys()}
                </Button>
              </Popover.Target>
              <Popover.Dropdown maw={280} aria-describedby={exportWarningId}>
                <Stack gap="xs">
                  <Text id={exportWarningId} size="sm">
                    {m.backup_export_keys_confirm_text()}
                  </Text>
                  <Group gap="xs" justify="flex-end">
                    <Button
                      data-autofocus
                      size="compact-sm"
                      variant="default"
                      disabled={saving}
                      onClick={() => setConfirmingExportKeys(false)}
                    >
                      {m.common_cancel()}
                    </Button>
                    <Button size="compact-sm" color="danger" disabled={saving} onClick={exportConfigWithKeys}>
                      {m.backup_export_keys_confirm()}
                    </Button>
                  </Group>
                </Stack>
              </Popover.Dropdown>
            </Popover>
            <Button variant="default" disabled={saving} onClick={() => fileRef.current?.click()}>
              {m.backup_import()}
            </Button>
          </Group>

          <Popover
            trapFocus
            returnFocus
            opened={confirmingReset}
            onChange={setConfirmingReset}
            closeOnEscape={!saving}
            closeOnClickOutside={!saving}
            withArrow
            position="bottom-end"
            shadow="md"
          >
            <Popover.Target>
              <Button
                variant="subtle"
                color="danger"
                size="sm"
                disabled={saving}
                onClick={(event) => {
                  event.currentTarget.focus();
                  setConfirmingReset((open) => !open);
                }}
              >
                {m.backup_reset()}
              </Button>
            </Popover.Target>
            <Popover.Dropdown maw={280} aria-describedby={resetWarningId}>
              <Stack gap="xs">
                <Text id={resetWarningId} size="sm">
                  {m.backup_reset_confirm_text()}
                </Text>
                <Group gap="xs" justify="flex-end">
                  <Button
                    data-autofocus
                    size="compact-sm"
                    variant="default"
                    disabled={saving}
                    onClick={() => setConfirmingReset(false)}
                  >
                    {m.common_cancel()}
                  </Button>
                  <Button size="compact-sm" color="danger" loading={saving} onClick={reset}>
                    {m.backup_reset_confirm()}
                  </Button>
                </Group>
              </Stack>
            </Popover.Dropdown>
          </Popover>
        </Group>

        {/* Drag and Drop Zone */}
        <Paper
          component="button"
          type="button"
          p={{ base: 16, sm: 24 }}
          radius={12}
          withBorder
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void inspectConfig(file);
          }}
          onClick={() => fileRef.current?.click()}
          className={cls.dropzone}
          data-dragging={dragging || undefined}
        >
          <Stack gap={8} align="center">
            <ArchiveIcon width={24} height={24} style={{ color: 'var(--mantine-color-dimmed)' }} />
            <Text size="sm" fw={600}>
              {m.backup_drop_label()}
            </Text>
            <Text size="xs" c="dimmed">
              {m.backup_drop_hint()}
            </Text>
          </Stack>
        </Paper>

        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          hidden
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            if (f) void inspectConfig(f);
            e.currentTarget.value = '';
          }}
        />

        {/* Parsed summary preview */}
        {parsedPreview && (
          <Paper
            p="md"
            radius={12}
            withBorder
            style={{ backgroundColor: 'var(--mantine-color-default)', boxShadow: 'none' }}
          >
            <Stack gap="xs">
              <Group justify="space-between" align="center">
                <Group gap={8} align="center">
                  <CheckCircleIcon width={16} height={16} style={{ color: 'var(--mantine-color-teal-6)' }} />
                  <Text size="sm" fw={600}>
                    {m.backup_preview_ready()}
                  </Text>
                </Group>
                <Popover
                  trapFocus
                  returnFocus
                  opened={confirmingLoss}
                  onChange={setConfirmingImport}
                  closeOnEscape={!saving}
                  closeOnClickOutside={!saving}
                  withArrow
                  position="bottom-end"
                  shadow="md"
                >
                  <Popover.Target>
                    <Button
                      size="xs"
                      color="cinnabar"
                      loading={saving}
                      onClick={(event) => {
                        event.currentTarget.focus();
                        if (confirmingLoss) setConfirmingImport(false);
                        else applyImport();
                      }}
                    >
                      {m.backup_apply_import()}
                    </Button>
                  </Popover.Target>
                  <Popover.Dropdown maw={320} aria-describedby={importWarningId}>
                    <Stack gap="xs">
                      <Stack id={importWarningId} gap={4}>
                        <Text size="sm">{m.backup_import_loss_confirm_text()}</Text>
                        {losing.map((p) => (
                          <Text key={p.id} dir="auto" size="sm" fw={600} style={{ overflowWrap: 'anywhere' }}>
                            {p.label || p.id}
                          </Text>
                        ))}
                      </Stack>
                      <Group gap="xs" justify="flex-end">
                        <Button
                          data-autofocus
                          size="compact-sm"
                          variant="default"
                          disabled={saving}
                          onClick={() => setConfirmingImport(false)}
                        >
                          {m.common_cancel()}
                        </Button>
                        <Button
                          size="compact-sm"
                          color="danger"
                          loading={saving}
                          onClick={() => applyImport(losing.map((p) => p.id))}
                        >
                          {m.backup_import_loss_confirm()}
                        </Button>
                      </Group>
                    </Stack>
                  </Popover.Dropdown>
                </Popover>
              </Group>
              <Text size="sm">{m.backup_import_replaces()}</Text>
              <Group gap="md">
                <Badge fz="xs" size="sm" variant="light" color="sand">
                  {m.backup_count_providers({ count: String(parsedPreview.providers) })}
                </Badge>
                <Badge fz="xs" size="sm" variant="light" color="sand">
                  {m.backup_count_glossaries({ count: String(parsedPreview.glossary) })}
                </Badge>
                <Badge fz="xs" size="sm" variant="light" color="sand">
                  {m.backup_count_rules({ count: String(parsedPreview.rules) })}
                </Badge>
              </Group>
              {losing.length > 0 && (
                <Text size="sm" c="danger">
                  {m.backup_import_loss_count({ count: losing.length })}
                </Text>
              )}
            </Stack>
          </Paper>
        )}

        {status && (
          <Alert
            icon={status.ok ? <CheckCircleIcon /> : <AlertCircleIcon />}
            color={status.ok ? 'cinnabar' : 'danger'}
            variant="light"
          >
            {status.msg}
          </Alert>
        )}
        {(pendingDrafts.length > 0 || checked) && (
          <Alert color="sand" variant="light">
            <Stack gap="xs" align="flex-start">
              <Text size="sm">
                {pendingDrafts.length > 0
                  ? m.backup_drafts_pending({ count: pendingDrafts.length })
                  : m.backup_drafts_done()}
              </Text>
              {checked && (
                <Text size="xs" c="dimmed">
                  {m.backup_drafts_checked({ passed: checked.passed, failed: checked.failed })}
                </Text>
              )}
              <Group gap="xs">
                {checkable.length > 0 && (
                  <Button
                    size="compact-sm"
                    loading={checking}
                    disabled={saving}
                    onClick={() => (httpOrigins.length ? setConfirmingHttp(true) : void validateImported())}
                  >
                    {m.backup_drafts_validate({ count: checkable.length })}
                  </Button>
                )}
                {onOpenProviders && (
                  <Button size="compact-sm" variant="default" disabled={checking} onClick={onOpenProviders}>
                    {m.backup_drafts_open_providers()}
                  </Button>
                )}
              </Group>
            </Stack>
          </Alert>
        )}
      </Stack>
      <CachePolicyConfirmation pending={pending} onClose={() => setPending(null)} />
      <Modal
        opened={confirmingHttp && httpOrigins.length > 0}
        onClose={() => setConfirmingHttp(false)}
        title={m.backup_http_title()}
        lockScroll={false}
        closeButtonProps={{ 'aria-label': m.common_close() }}
      >
        <Stack gap="md">
          <Text size="sm">{m.backup_http_warning()}</Text>
          <Stack gap={4}>
            {httpOrigins.map((origin) => (
              <Text key={origin} dir="ltr" size="sm" fw={600} style={{ overflowWrap: 'anywhere' }}>
                {origin}
              </Text>
            ))}
          </Stack>
          <Group justify="flex-end" gap="sm">
            <Button data-autofocus variant="default" onClick={() => setConfirmingHttp(false)}>
              {m.common_cancel()}
            </Button>
            <Button
              color="danger"
              disabled={!confirmingHttp || checking || saving}
              onClick={() => void validateImported()}
            >
              {m.provider_validate()}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </SettingsSection>
  );
}
