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
import { AlertCircleIcon } from '@/react-app/components/icons';
import { userClicksOnly } from '@/react-app/user-click';
import { m } from '@/paraglide/messages';
import { watchPublicConfig } from '@/services/config/public';
import type { ProviderNotice } from '@/services/stream';

const shown = new Set<string>();

/** Returns true when the notification takes responsibility for announcing this failure. */
export function showProviderNotice(data: ProviderNotice): boolean {
  // One notice per engine and reason: two different engines failing on
  // one page each get theirs.
  const key = `${data.providerId}:${data.reason}`;
  if (shown.has(key)) return false;
  shown.add(key);
  notifications.show({
    id: `provider-${key}`,
    color: 'danger',
    icon: <AlertCircleIcon />,
    autoClose: false,
    radius: 'lg',
    message: (
      <Stack gap={8} align="flex-start">
        <Text size="sm">
          {data.reason === 'unvalidated' ? m.error_provider_unvalidated() : m.error_provider_unavailable()}
        </Text>
        <Button
          {...userClicksOnly}
          size="compact-sm"
          variant="light"
          onClick={() => void sendMessage('openOptionsPage', undefined)}
        >
          {m.popup_open_settings()}
        </Button>
      </Stack>
    ),
  });
  return true;
}

export default function ProviderNoticeApp() {
  useEffect(() => {
    const stopMessages = onMessage('showProviderNotice', ({ data }) => {
      showProviderNotice(data);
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
