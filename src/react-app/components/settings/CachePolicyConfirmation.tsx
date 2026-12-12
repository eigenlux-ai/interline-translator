import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import type { CacheConfig } from '@/data/models';
import { m } from '@/paraglide/messages.js';
import { getLocale } from '@/paraglide/runtime.js';

export function needsCachePreview(saved: CacheConfig, next: CacheConfig): boolean {
  return !next.enabled || next.ttlDays < saved.ttlDays;
}

export interface PendingCacheDeletion {
  enabled: boolean;
  count: number;
  onConfirm: () => void;
}

export default function CachePolicyConfirmation({
  pending,
  onClose,
}: {
  pending: PendingCacheDeletion | null;
  onClose: () => void;
}) {
  return (
    <Modal
      opened={pending !== null}
      onClose={onClose}
      title={m.cache_confirm_title()}
      lockScroll={false}
      closeButtonProps={{ 'aria-label': m.common_close() }}
    >
      {pending && (
        <Stack gap="md">
          <Stack gap={4}>
            <Text size="sm">{pending.enabled ? m.cache_confirm_shorten() : m.cache_confirm_off()}</Text>
            <Text size="sm" fw={600} data-testid="cache-confirm-count">
              {m.cache_confirm_count({ count: pending.count.toLocaleString(getLocale()) })}
            </Text>
          </Stack>
          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={onClose}>
              {m.common_cancel()}
            </Button>
            <Button
              color="danger"
              onClick={() => {
                onClose();
                pending.onConfirm();
              }}
            >
              {m.cache_confirm_action()}
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
