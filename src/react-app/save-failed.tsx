import { notifications } from '@mantine/notifications';
import { AlertCircleIcon } from '@/react-app/components/icons';
import { m } from '@/paraglide/messages.js';

/** The one notice for a refused settings write. Its fixed id keeps repeated failures from stacking. */
export function saveFailed(e: unknown): void {
  notifications.show({
    id: 'save-failed',
    color: 'danger',
    autoClose: false,
    icon: <AlertCircleIcon />,
    message: m.backup_save_failed({ error: e instanceof Error ? e.message : String(e) }),
  });
}

/** For controls that save on change and have nothing else to do when the write is refused. */
export function reportSave(write: void | Promise<void>): void {
  void Promise.resolve(write).catch(saveFailed);
}
