import { useEffect, useId, useRef, useState } from 'react';
import { Button, Group, Popover, Stack, Text, type ButtonProps } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { m } from '@/paraglide/messages.js';
import { AlertCircleIcon } from '../icons';

interface ConfirmActionProps {
  label: string;
  message: string;
  confirmLabel?: string;
  disabled?: boolean;
  size?: ButtonProps['size'];
  position?: 'bottom-start' | 'bottom-end';
  onConfirm: () => void | Promise<unknown>;
}

export default function ConfirmAction({
  label,
  message,
  confirmLabel = label,
  disabled,
  size,
  position = 'bottom-end',
  onConfirm,
}: ConfirmActionProps) {
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const descriptionId = useId();
  const submitted = useRef(false);
  const target = useRef<HTMLButtonElement>(null);

  // A confirmed mutation can remove the trigger during the optimistic config update,
  // or disable it when the write settles (e.g. after deleting the last cache entry).
  const restoreMissingTarget = useRef<() => void>(() => {});
  useEffect(() => () => restoreMissingTarget.current(), []);

  const confirm = async () => {
    if (submitted.current || disabled) return;
    submitted.current = true;
    setBusy(true);
    const button = target.current;
    const dialog = button?.ownerDocument.getElementById(button.getAttribute('aria-controls') ?? '');
    const heading = button?.closest('section')?.querySelector('h2');
    restoreMissingTarget.current = () =>
      requestAnimationFrame(() => {
        if (!heading?.isConnected || (button?.isConnected && !button.disabled)) return;
        const owner = heading.ownerDocument;
        if (owner.activeElement === owner.body || dialog?.contains(owner.activeElement)) heading.focus();
      });
    try {
      await onConfirm();
    } catch (e) {
      notifications.show({
        color: 'danger',
        autoClose: false,
        icon: <AlertCircleIcon />,
        message: m.backup_save_failed({ error: e instanceof Error ? e.message : String(e) }),
      });
    } finally {
      setBusy(false);
      setOpened(false);
      restoreMissingTarget.current();
    }
  };

  return (
    <Popover
      opened={opened}
      onChange={setOpened}
      closeOnEscape={!busy}
      closeOnClickOutside={!busy}
      position={position}
      trapFocus
      returnFocus
      withArrow
      shadow="md"
    >
      <Popover.Target>
        <Button
          ref={target}
          variant="subtle"
          color="danger"
          size={size}
          disabled={disabled || busy}
          onClick={(event) => {
            event.currentTarget.focus();
            submitted.current = false;
            setOpened((open) => !open);
          }}
        >
          {label}
        </Button>
      </Popover.Target>
      <Popover.Dropdown maw={240} aria-describedby={descriptionId}>
        <Stack gap="xs">
          <Text id={descriptionId} size="sm">
            {message}
          </Text>
          <Group gap="xs" justify="flex-end">
            <Button data-autofocus size="compact-sm" variant="default" disabled={busy} onClick={() => setOpened(false)}>
              {m.common_cancel()}
            </Button>
            <Button size="compact-sm" color="danger" loading={busy} disabled={disabled} onClick={confirm}>
              {confirmLabel}
            </Button>
          </Group>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
}
