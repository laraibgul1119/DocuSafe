import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import {
  SETTING_NOTIFICATIONS_ENABLED,
  getBoolSetting,
  setBoolSetting,
} from '@/data/database';
import {
  DocumentValidationError,
  bootStore,
  deleteDocument as deleteStoredDocument,
  insertDocument,
  updateDocument as updateStoredDocument,
  type StoreBoot,
} from '@/data/document-store';
import type { DocumentInput, DocumentRecord } from '@/data/documents';
import { useTheme } from '@/hooks/use-theme';
import {
  cancelAllReminders,
  cancelDocumentReminders,
  configureReminderChannel,
  ensurePermissionRequested,
  readPermissionState,
  resyncAllReminders,
  scheduleDocumentReminders,
  syncNotificationPermission,
  type NotificationPermissionState,
} from '@/lib/reminders';

type DocumentsContextValue = {
  documents: DocumentRecord[];
  notificationsEnabled: boolean;
  /** Device-level notification permission, kept in step with the native APIs. */
  notificationPermission: NotificationPermissionState;
  /** Re-reads the device permission without prompting (e.g. back from Settings). */
  refreshNotificationPermission: () => Promise<NotificationPermissionState>;
  setNotificationsEnabled: (enabled: boolean) => void;
  addDocument: (input: DocumentInput) => DocumentRecord;
  updateDocument: (id: string, input: DocumentInput) => DocumentRecord | undefined;
  deleteDocument: (id: string) => void;
  getDocument: (id: string) => DocumentRecord | undefined;
  /** The last storage-level failure, so a screen can report it once (9.7). */
  lastError: string | null;
  clearLastError: () => void;
};

const DocumentsContext = createContext<DocumentsContextValue | null>(null);

/**
 * Data-access layer for the screens (documentation section 9.4). Every
 * operation is synchronous, backed by SQLite, the private image folder and
 * the local notification scheduler; the screens call this exact API without
 * knowing which store is behind it.
 */
/** The last known permission from the settings table; never throws. */
function storedPermission(): NotificationPermissionState {
  try {
    return readPermissionState();
  } catch {
    return 'undetermined';
  }
}

export function DocumentsProvider({ children }: { children: ReactNode }) {
  // Lazy initializer: bootStore opens the database and sweeps orphaned
  // photos, so it must run once, not on every provider render.
  const [boot, setBoot] = useState<StoreBoot>(() => bootStore());
  const [documents, setDocuments] = useState<DocumentRecord[]>(() =>
    boot.ok ? boot.documents : [],
  );
  const [notificationsEnabled, setNotificationsEnabledState] = useState<boolean>(() =>
    boot.ok ? getBoolSetting(SETTING_NOTIFICATIONS_ENABLED, true) : true,
  );
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>(storedPermission);
  const [lastError, setLastError] = useState<string | null>(null);

  // Prepare the notification handler and Android channel once, then rebuild
  // the device schedule so pending reminders always match the stored rows
  // (documentation section 9.6).
  useEffect(() => {
    if (!boot.ok) return;
    configureReminderChannel();
    void resyncAllReminders(documents, notificationsEnabled)
      .catch(() => undefined)
      .finally(() => setNotificationPermission(storedPermission()));
    // Intentionally mount-only: later changes reschedule through the API below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boot]);

  const retryBoot = () => {
    const next = bootStore();
    setBoot(next);
    if (next.ok) {
      setDocuments(next.documents);
      setNotificationsEnabledState(getBoolSetting(SETTING_NOTIFICATIONS_ENABLED, true));
      setNotificationPermission(storedPermission());
    }
  };

  const value = useMemo<DocumentsContextValue>(() => {
    /** Records a storage-level failure; validation failures are field errors. */
    const noteFailure = (error: unknown) => {
      if (!(error instanceof DocumentValidationError)) {
        setLastError(error instanceof Error ? error.message : 'The change could not be saved.');
      }
    };

    /** Storage failures during a save are reported, then rethrown to the screen. */
    const failSave = (error: unknown): never => {
      noteFailure(error);
      throw error;
    };

    /** Copies the stored permission into state, so the UI can explain a denial. */
    const syncPermission = () => setNotificationPermission(storedPermission());

    const refreshNotificationPermission = async (): Promise<NotificationPermissionState> => {
      const state = await syncNotificationPermission();
      setNotificationPermission(state);
      // The user may have just allowed notifications in the phone settings.
      // Rebuild the schedule so the saved reminders start firing without
      // needing to edit each record again.
      if (state === 'granted' && notificationsEnabled) {
        await resyncAllReminders(documents, true).catch(() => undefined);
      }
      return state;
    };

    return {
      documents,
      notificationsEnabled,
      notificationPermission,
      refreshNotificationPermission,
      lastError,
      clearLastError: () => setLastError(null),

      setNotificationsEnabled: (enabled) => {
        // The setting is updated first, then the schedule is cancelled or
        // restored to match it (documentation section 9.6). A failed write
        // leaves the previous preference untouched.
        try {
          setBoolSetting(SETTING_NOTIFICATIONS_ENABLED, enabled);
        } catch (error) {
          noteFailure(error);
          return;
        }
        setNotificationsEnabledState(enabled);

        if (enabled) {
          void (async () => {
            // Asks once when permission is still undetermined, then rebuilds
            // the schedule only if the device actually granted permission.
            await ensurePermissionRequested().catch(() => undefined);
            syncPermission();
            await resyncAllReminders(documents, true).catch(() => undefined);
            syncPermission();
          })();
        } else {
          void cancelAllReminders().catch(() => undefined);
        }
      },

      addDocument: (input) => {
        try {
          const record = insertDocument(input);
          setDocuments((current) => [record, ...current]);
          void scheduleDocumentReminders(record, notificationsEnabled)
            .catch(() => undefined)
            .finally(syncPermission);
          return record;
        } catch (error) {
          return failSave(error);
        }
      },

      updateDocument: (id, input) => {
        try {
          const updated = updateStoredDocument(id, input);
          if (!updated) return undefined;
          setDocuments((current) => current.map((item) => (item.id === id ? updated : item)));
          void scheduleDocumentReminders(updated, notificationsEnabled)
            .catch(() => undefined)
            .finally(syncPermission);
          return updated;
        } catch (error) {
          return failSave(error);
        }
      },

      deleteDocument: (id) => {
        try {
          // Reminders are cancelled first, then the photo file and the row,
          // so no notification can fire for a record that no longer exists.
          void cancelDocumentReminders(id).catch(() => undefined);
          deleteStoredDocument(id);
          setDocuments((current) => current.filter((item) => item.id !== id));
        } catch (error) {
          noteFailure(error);
        }
      },

      getDocument: (id) => documents.find((document) => document.id === id),
    };
  }, [documents, notificationsEnabled, notificationPermission, lastError]);

  // Permissions can be changed in the phone settings while DocuSafe is in
  // the background. Refresh on return so the confirmation, details and
  // reminders screens never keep showing a stale "blocked" state.
  useEffect(() => {
    if (!boot.ok) return;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void value.refreshNotificationPermission();
    });
    return () => subscription.remove();
  }, [boot.ok, value]);

  if (!boot.ok) return <StorageFallback message={boot.message} onRetry={retryBoot} />;

  return <DocumentsContext.Provider value={value}>{children}</DocumentsContext.Provider>;
}

/**
 * Shown when the database cannot be opened: the previous data is left
 * untouched and the user can retry (documentation section 9.7).
 */
function StorageFallback({ message, onRetry }: { message: string; onRetry: () => void }) {
  const theme = useTheme();

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 14,
        padding: 28,
        backgroundColor: theme.background,
      }}>
      <Icon name="alert-circle-outline" size={44} color={theme.amber} />
      <AppText variant="displaySmall" style={{ textAlign: 'center' }}>
        Your vault could not be opened
      </AppText>
      <AppText variant="body" tone="textSecondary" style={{ textAlign: 'center' }}>
        {message} No stored record has been changed. Try again in a moment.
      </AppText>
      <Button label="Try again" icon="refresh" onPress={onRetry} />
    </View>
  );
}

export function useDocuments(): DocumentsContextValue {
  const value = useContext(DocumentsContext);
  if (!value) throw new Error('useDocuments must be used inside DocumentsProvider');
  return value;
}
