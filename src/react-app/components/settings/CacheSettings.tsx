/**
 * @module react-app/components/settings/CacheSettings
 *
 * Translation cache management: how many translations are stored, and scoped
 * clearing (web pages / video subtitles / everything). The cache lives in the
 * background's IndexedDB, so reads and clears go through the typed cache
 * messages (services/translation/cache/server). Clearing is the way out of a
 * bad cached translation without switching models: clear, then translate the
 * page again.
 */

import { useEffect, useState } from 'react';
import { Button, Group, Paper, Stack, Text } from '@mantine/core';
import { sendMessage } from '@/core/messaging';
import type { CacheClearScope, CacheStats } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';
import SettingsSection from './SettingsSection';

export default function CacheSettings() {
  const [stats, setStats] = useState<CacheStats | null>(null);
  const [busy, setBusy] = useState<CacheClearScope | null>(null);
  const [status, setStatus] = useState<'ok' | 'error' | null>(null);

  useEffect(() => {
    sendMessage('getCacheStats', undefined).then(setStats, () => setStatus('error'));
  }, []);

  const clear = async (scope: CacheClearScope) => {
    setStatus(null);
    setBusy(scope);
    try {
      setStats(await sendMessage('clearTranslationCache', scope));
      setStatus('ok');
    } catch {
      setStatus('error');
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
      <Stack gap="sm">
        {rows.map(({ scope, title, desc, count }) => (
          <Paper key={scope} withBorder radius={12} p="md">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
              <Stack gap={2} style={{ flex: '1 1 240px', minWidth: 0 }}>
                <Text fw={600}>{title}</Text>
                <Text size="sm" c="dimmed">
                  {desc}
                </Text>
                <Text size="sm" c="dimmed" data-testid={`cache-count-${scope}`}>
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

      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Text size="sm" c="dimmed" style={{ flex: '1 1 240px' }}>
          {m.cache_ttl_note()}
        </Text>
        <Button
          variant="subtle"
          color="danger"
          loading={busy === 'all'}
          disabled={busy !== null || total === 0}
          onClick={() => void clear('all')}
        >
          {m.cache_clear_all()}
        </Button>
      </Group>

      {status && (
        <Text role="status" size="sm" c={status === 'error' ? 'red' : 'dimmed'}>
          {status === 'error' ? m.cache_failed() : m.cache_cleared()}
        </Text>
      )}
    </SettingsSection>
  );
}
