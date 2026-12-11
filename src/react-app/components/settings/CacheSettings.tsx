/**
 * @module react-app/components/settings/CacheSettings
 *
 * Translation cache management: how many translations are stored, and scoped
 * clearing (web pages / video subtitles / everything). The cache lives in the
 * background's IndexedDB, so reads and clears go through the typed cache
 * messages (services/translation/cache/server). Clearing is the way out of a
 * bad cached translation without switching models: clear, then translate the
 * page again. The cache policy (on/off, lifetime, renewal) is ordinary config
 * (config.cache), enforced by the background cache layer.
 */

import { useEffect, useState } from 'react';
import { Button, Group, Modal, NumberInput, Paper, SegmentedControl, Stack, Switch, Text } from '@mantine/core';
import { sendMessage } from '@/core/messaging';
import type { CacheClearScope, CacheConfig, CacheStats, Config } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import { CACHE_TTL_DAYS, CACHE_TTL_PRESETS } from '@/services/config/cache-defaults';
import ConfirmAction from './ConfirmAction';
import SettingsSection from './SettingsSection';

const CUSTOM = 'custom';
const RENEW = 'renew';
const FIXED = 'fixed';
const isPreset = (days: number) => (CACHE_TTL_PRESETS as readonly number[]).includes(days);

/** The policy form while it is being edited: the day count may be mid-typing. */
type Draft = Omit<CacheConfig, 'ttlDays'> & { ttlDays: number | string };

interface CacheSettingsProps {
  config: Config;
  onPatch: (partial: Partial<Config>) => Promise<void>;
}

export default function CacheSettings({ config, onPatch }: CacheSettingsProps) {
  const saved = config.cache;
  const [stats, setStats] = useState<CacheStats | null>(null);
  const [busy, setBusy] = useState<CacheClearScope | 'save' | null>(null);
  const [status, setStatus] = useState<'cleared' | 'saved' | 'error' | null>(null);
  const [error, setError] = useState('');
  const reportError = (e: unknown) => {
    setError(e instanceof Error ? e.message : String(e));
    setStatus('error');
  };
  /** Unsaved policy edits; null = the form shows the saved policy. */
  const [draft, setDraft] = useState<Draft | null>(null);
  // "Custom" is a UI choice: a typed value that equals a preset keeps its input open.
  const [customPicked, setCustomPicked] = useState<boolean | null>(null);
  /** A save that would delete cached entries, waiting for confirmation. */
  const [pending, setPending] = useState<{ next: CacheConfig; count: number } | null>(null);

  useEffect(() => {
    sendMessage('getCacheStats', undefined).then(setStats, reportError);
  }, []);

  const form: Draft = draft ?? saved;
  const days = Number(form.ttlDays);
  const daysValid = Number.isInteger(days) && days >= CACHE_TTL_DAYS.min && days <= CACHE_TTL_DAYS.max;
  const custom = customPicked ?? !isPreset(days);
  const dirty =
    draft !== null &&
    (draft.enabled !== saved.enabled || days !== saved.ttlDays || draft.renewOnHit !== saved.renewOnHit);
  const edit = (partial: Partial<Draft>) => setDraft({ ...form, ...partial });
  const discard = () => {
    setDraft(null);
    setCustomPicked(null);
  };

  const save = async (next: CacheConfig, confirmed: boolean) => {
    setStatus(null);
    setBusy('save');
    try {
      // Off drops every entry; a shorter lifetime drops what it expires. Say how many first.
      if (!confirmed && (!next.enabled || next.ttlDays < saved.ttlDays)) {
        const count = await sendMessage('previewCachePolicy', next);
        if (count > 0) return setPending({ next, count });
      }
      await onPatch({ cache: next });
      setStats(await sendMessage('applyCachePolicy', undefined));
      discard();
      setStatus('saved');
    } catch (e) {
      reportError(e);
    } finally {
      setBusy(null);
    }
  };
  const note = !form.enabled ? m.cache_note_off() : form.renewOnHit ? m.cache_note_renew() : m.cache_note_fixed();

  const clear = async (scope: CacheClearScope) => {
    setStatus(null);
    setBusy(scope);
    try {
      setStats(await sendMessage('clearTranslationCache', scope));
      setStatus('cleared');
    } catch (e) {
      reportError(e);
    } finally {
      setBusy(null);
    }
  };

  const rows: Array<{ scope: Exclude<CacheClearScope, 'all'>; title: string; desc: string; count?: number }> = [
    { scope: 'page', title: m.cache_page_title(), desc: m.cache_page_desc(), count: stats?.page },
    { scope: 'subtitle', title: m.cache_subtitle_title(), desc: m.cache_subtitle_desc(), count: stats?.subtitle },
  ];
  const total = stats ? stats.page + stats.subtitle : undefined;

  return (
    <SettingsSection title={m.cache_title()} description={m.cache_description()}>
      <Stack gap="md">
        <Switch
          label={m.cache_enabled()}
          checked={form.enabled}
          onChange={(event) => edit({ enabled: event.currentTarget.checked })}
        />
        <Stack gap={8}>
          <Text fw={500} size="sm" c={form.enabled ? undefined : 'dimmed'}>
            {m.cache_duration()}
          </Text>
          <SegmentedControl
            aria-label={m.cache_duration()}
            disabled={!form.enabled}
            value={custom ? CUSTOM : String(days)}
            data={[
              ...CACHE_TTL_PRESETS.map((preset) => ({
                value: String(preset),
                label: m.cache_duration_days({ days: preset }),
              })),
              { value: CUSTOM, label: m.cache_duration_custom() },
            ]}
            onChange={(value) => {
              setCustomPicked(value === CUSTOM);
              if (value !== CUSTOM) edit({ ttlDays: Number(value) });
            }}
            style={{ alignSelf: 'flex-start' }}
          />
          {custom && (
            <NumberInput
              label={m.cache_custom_days()}
              disabled={!form.enabled}
              min={CACHE_TTL_DAYS.min}
              max={CACHE_TTL_DAYS.max}
              allowDecimal={false}
              allowNegative={false}
              clampBehavior="none"
              value={form.ttlDays}
              onChange={(ttlDays) => edit({ ttlDays })}
              error={form.enabled && !daysValid ? m.cache_days_error() : undefined}
              maw={240}
            />
          )}
        </Stack>
        <Stack gap={8}>
          <Text fw={500} size="sm" c={form.enabled ? undefined : 'dimmed'}>
            {m.cache_expiry()}
          </Text>
          <SegmentedControl
            aria-label={m.cache_expiry()}
            disabled={!form.enabled}
            value={form.renewOnHit ? RENEW : FIXED}
            data={[
              { value: RENEW, label: m.cache_renew() },
              { value: FIXED, label: m.cache_fixed() },
            ]}
            onChange={(value) => edit({ renewOnHit: value === RENEW })}
            style={{ alignSelf: 'flex-start' }}
          />
        </Stack>
        <Text size="xs" c="dimmed" lh={1.5} data-testid="cache-policy-note">
          {note}
        </Text>
        {dirty && (
          <Group justify="flex-end" gap="sm">
            <Button variant="default" disabled={busy === 'save'} onClick={discard}>
              {m.cache_discard()}
            </Button>
            <Button
              loading={busy === 'save'}
              disabled={busy !== null || (form.enabled && !daysValid)}
              onClick={() =>
                void save(
                  { enabled: form.enabled, ttlDays: daysValid ? days : saved.ttlDays, renewOnHit: form.renewOnHit },
                  false
                )
              }
            >
              {m.cache_save()}
            </Button>
          </Group>
        )}
      </Stack>

      <Stack gap="sm">
        {rows.map(({ scope, title, desc, count }) => (
          <Paper key={scope} withBorder radius={12} p="md">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
              <Stack gap={2} style={{ flex: '1 1 240px', minWidth: 0 }}>
                <Text fw={600}>{title}</Text>
                <Text size="xs" c="dimmed" lh={1.5}>
                  {desc}
                </Text>
                <Text size="xs" c="dimmed" lh={1.5} data-testid={`cache-count-${scope}`}>
                  {count === undefined ? '…' : m.cache_entries({ count: count.toLocaleString(getLocale()) })}
                </Text>
              </Stack>
              <Button
                variant="light"
                loading={busy === scope}
                disabled={busy !== null || count === 0}
                onClick={() => void clear(scope)}
              >
                {m.cache_clear()}
              </Button>
            </Group>
          </Paper>
        ))}
      </Stack>

      <Group justify="flex-end">
        <ConfirmAction
          label={m.cache_clear_all()}
          message={
            m.cache_clear_all_confirm() +
            (total === undefined ? '' : ' ' + m.cache_confirm_count({ count: total.toLocaleString(getLocale()) }))
          }
          disabled={busy !== null || total === 0}
          onConfirm={() => clear('all')}
        />
      </Group>

      {status && (
        <Text role="status" size="sm" c={status === 'error' ? 'danger' : 'dimmed'}>
          {status === 'error' ? m.cache_failed({ error }) : status === 'saved' ? m.cache_saved() : m.cache_cleared()}
        </Text>
      )}

      <Modal
        opened={pending !== null}
        onClose={() => setPending(null)}
        title={m.cache_confirm_title()}
        lockScroll={false}
        closeButtonProps={{ 'aria-label': m.common_close() }}
      >
        {pending && (
          <Stack gap="md">
            <Stack gap={4}>
              <Text size="sm">{pending.next.enabled ? m.cache_confirm_shorten() : m.cache_confirm_off()}</Text>
              <Text size="sm" fw={600} data-testid="cache-confirm-count">
                {m.cache_confirm_count({ count: pending.count.toLocaleString(getLocale()) })}
              </Text>
            </Stack>
            <Group justify="flex-end" gap="sm">
              <Button variant="default" onClick={() => setPending(null)}>
                {m.common_cancel()}
              </Button>
              <Button
                color="danger"
                onClick={() => {
                  const { next } = pending;
                  setPending(null);
                  void save(next, true);
                }}
              >
                {m.cache_confirm_action()}
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </SettingsSection>
  );
}
