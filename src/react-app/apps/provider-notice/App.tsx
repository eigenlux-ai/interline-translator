/**
 * Explains a failed translation whose cause is the chosen engine: a draft that
 * still needs validation, or one that failed validation or was switched off.
 * In-page surfaces keep their generic failure state; this one notification
 * says why and links to settings. Top frame only (float-ui), so a failure in a
 * sub-frame input still surfaces here.
 */
import { useEffect } from 'react';
import { Button, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { onMessage, sendMessage } from '@/core/messaging';
import { m } from '@/paraglide/messages';
import { watchPublicConfig } from '@/services/config/public';

export default function ProviderNoticeApp() {
  useEffect(() => {
    // Page translation keeps sending batches as the reader scrolls; once per
    // reason per page load is enough. A config change may fix (or change) the
    // cause, so it re-arms the notice.
    const shown = new Set<string>();
    const stopMessages = onMessage('showProviderNotice', ({ data }) => {
      if (shown.has(data.reason)) return;
      shown.add(data.reason);
      notifications.show({
        id: `provider-${data.reason}`,
        color: 'danger',
        autoClose: 8000,
        message: (
          <Stack gap={6} align="flex-start">
            <Text size="sm">
              {data.reason === 'unvalidated' ? m.error_provider_unvalidated() : m.error_provider_unavailable()}
            </Text>
            <Button size="compact-xs" variant="light" onClick={() => void sendMessage('openOptionsPage', undefined)}>
              {m.provider_notice_open_settings()}
            </Button>
          </Stack>
        ),
      });
    });
    const stopWatching = watchPublicConfig(() => shown.clear());
    return () => {
      stopMessages();
      stopWatching();
    };
  }, []);
  return null;
}
