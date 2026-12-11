/**
 * Explains a failed translation whose cause is the chosen engine: a draft that
 * still needs validation, or one that failed validation or was switched off.
 * The notice links to settings in the top frame (float-ui), including failures
 * from inputs inside subframes.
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
    // engine and reason per page load is enough. A config change may fix (or change) the
    // cause, so it re-arms the notice.
    const shown = new Set<string>();
    const stopMessages = onMessage('showProviderNotice', ({ data }) => {
      // One notice per engine and reason: two different engines failing on
      // one page each get theirs.
      const key = `${data.providerId}:${data.reason}`;
      if (shown.has(key)) return;
      shown.add(key);
      notifications.show({
        id: `provider-${key}`,
        color: 'danger',
        autoClose: false,
        radius: 'lg',
        message: (
          <Stack gap={8} align="flex-start">
            <Text size="sm">
              {data.reason === 'unvalidated' ? m.error_provider_unvalidated() : m.error_provider_unavailable()}
            </Text>
            <Button size="compact-sm" variant="light" onClick={() => void sendMessage('openOptionsPage', undefined)}>
              {m.popup_open_settings()}
            </Button>
          </Stack>
        ),
      });
    });
    const clearNotices = () => {
      for (const key of shown) notifications.hide(`provider-${key}`);
      shown.clear();
    };
    const stopWatching = watchPublicConfig(clearNotices);
    return () => {
      stopMessages();
      stopWatching();
      clearNotices();
    };
  }, []);
  return null;
}
