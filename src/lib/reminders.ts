import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';

import {
  SETTING_NOTIFICATION_PERMISSION,
  getSetting,
  setSetting,
} from '@/data/database';
import type { DocumentRecord } from '@/data/documents';
import { addDays, formatDate, parseISODate, type ReminderOffset } from '@/lib/dates';

/**
 * Local reminder scheduling, as designed in documentation section 9.5.
 *
 * When a record is saved with reminders enabled, the backend subtracts 90, 30
 * and 7 days from the expiry date and asks the device scheduler to trigger a
 * notification on each of those dates at 09:00 local time. Only dates that
 * are still in the future are scheduled; editing or deleting a record
 * re-runs the same rules so no notification can fire for a record that no
 * longer exists.
 *
 * Notification permission is requested the first time the user turns
 * reminders on or saves a record with reminders enabled, and the result is
 * stored in the settings table, so the app never asks twice. A denied
 * permission never blocks a save.
 */

/** The scheduler only runs on real devices; web has no local notifications. */
const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

const CHANNEL_ID = 'docusafe-reminders';
const CHANNEL_LIGHT_COLOR = '#153D32';
const REMINDER_OFFSETS: ReminderOffset[] = [90, 30, 7];
const REMINDER_HOUR = 9;

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined';

function permissionStateOf(response: {
  granted: boolean;
  canAskAgain: boolean;
}): NotificationPermissionState {
  if (response.granted) return 'granted';
  // Not granted and no longer askable means the user declined the prompt.
  return response.canAskAgain ? 'undetermined' : 'denied';
}

function identifierFor(documentId: string, offset: ReminderOffset): string {
  return `docusafe-${documentId}-${offset}`;
}

function reminderDate(expiryDate: string, offset: ReminderOffset): Date {
  const iso = addDays(expiryDate, -offset);
  const date = parseISODate(iso);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), REMINDER_HOUR, 0, 0, 0);
}

/** The permission state last stored in the settings table. */
export function readPermissionState(): NotificationPermissionState {
  const value = getSetting(SETTING_NOTIFICATION_PERMISSION);
  return value === 'granted' || value === 'denied' ? value : 'undetermined';
}

async function queryPermissionState(): Promise<NotificationPermissionState> {
  const settings = await Notifications.getPermissionsAsync();
  return permissionStateOf(settings);
}

/** Reads the device permission and keeps the stored copy in step with it. */
async function refreshPermissionState(): Promise<NotificationPermissionState> {
  const state = await queryPermissionState();
  if (state !== readPermissionState()) setSetting(SETTING_NOTIFICATION_PERMISSION, state);
  return state;
}

/**
 * Refreshes the stored permission state from the device without prompting.
 * The confirmation, details and reminders screens use this when returning
 * from the phone settings so a permission changed outside the app is picked
 * up straight away.
 */
export async function syncNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNative) return readPermissionState();
  try {
    return await refreshPermissionState();
  } catch {
    return readPermissionState();
  }
}

/**
 * Called the first time reminders are switched on or a record with reminders
 * is saved: asks the device for permission once and stores the result. Later
 * calls only refresh the stored state, so the user is never asked a second
 * time (documentation 9.5).
 */
export async function ensurePermissionRequested(): Promise<NotificationPermissionState> {
  if (!isNative) return 'undetermined';

  const stored = readPermissionState();
  if (stored === 'undetermined') {
    const response = await Notifications.requestPermissionsAsync();
    const state = permissionStateOf(response);
    setSetting(SETTING_NOTIFICATION_PERMISSION, state);
    return state;
  }

  const state = await refreshPermissionState();
  return state;
}

/**
 * Called when the app starts: shows incoming reminders, creates the Android
 * channel the permission prompt and delivery depend on, and makes the
 * notification banner, sound and lock-screen entry behave as expected.
 */
export function configureReminderChannel(): void {
  if (!isNative) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  // On Android 13+ the permission prompt only appears once a channel exists,
  // so this channel is created before permission is ever requested.
  void Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Expiry reminders',
    importance: AndroidImportance.HIGH,
    description: 'Reminders 90, 30 and 7 days before a document expires',
    lightColor: CHANNEL_LIGHT_COLOR,
    vibrationPattern: [0, 250, 250, 250],
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
  }).catch(() => undefined);
}

async function cancelOne(identifier: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(identifier).catch(() => undefined);
}

/** Cancels every pending notification of a single record. */
export async function cancelDocumentReminders(documentId: string): Promise<void> {
  if (!isNative) return;
  await Promise.all(REMINDER_OFFSETS.map((offset) => cancelOne(identifierFor(documentId, offset))));
}

/** Cancels every pending notification in the app. */
export async function cancelAllReminders(): Promise<void> {
  if (!isNative) return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}

/**
 * Schedules the 90, 30 and 7 day reminders of one record that are still in
 * the future, after clearing whatever that record had scheduled before.
 */
export async function scheduleDocumentReminders(
  document: DocumentRecord,
  masterEnabled: boolean,
): Promise<void> {
  if (!isNative) return;

  await cancelDocumentReminders(document.id);
  if (!masterEnabled || document.remindersEnabled === false) return;

  // Saving a record is the moment the user expects a notification to appear
  // on the phone, so an undetermined permission is asked for right here —
  // once. A denied permission never blocks a save; the record simply has no
  // scheduled notifications until permission is granted (documentation 6.3).
  let permission = await refreshPermissionState();
  if (permission === 'undetermined') permission = await ensurePermissionRequested();
  if (permission !== 'granted') return;

  await scheduleFutureReminders(document);
}

async function scheduleFutureReminders(document: DocumentRecord): Promise<void> {
  const now = Date.now();

  for (const offset of REMINDER_OFFSETS) {
    const triggerDate = reminderDate(document.expiryDate, offset);
    if (triggerDate.getTime() <= now) continue;

    try {
      await Notifications.scheduleNotificationAsync({
        identifier: identifierFor(document.id, offset),
        content: {
          title: `${document.name} expires in ${offset} days`,
          body: `It expires on ${formatDate(document.expiryDate, 'long')}. Open DocuSafe to renew or update the record.`,
          subtitle: 'DocuSafe',
          color: CHANNEL_LIGHT_COLOR,
          data: { documentId: document.id, url: `/document/${document.id}` },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
          channelId: CHANNEL_ID,
        },
      });
    } catch {
      // Scheduling failures never block a save; the schedule is rebuilt at
      // the next launch by resyncAllReminders().
    }
  }
}

/**
 * Rebuilds the whole schedule from the current records: used once when the
 * app starts and whenever the master notification switch changes, so a
 * changed expiry date replaces its old reminders with the new ones.
 */
export async function resyncAllReminders(
  documents: DocumentRecord[],
  masterEnabled: boolean,
): Promise<void> {
  if (!isNative) return;

  await cancelAllReminders();
  if (!masterEnabled) return;

  const permission = await refreshPermissionState();
  if (permission !== 'granted') return;

  for (const document of documents) {
    if (document.remindersEnabled === false) continue;
    await scheduleFutureReminders(document);
  }
}
