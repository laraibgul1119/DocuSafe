/**
 * Reminder scheduling tests for documentation section 9.5: the 90 / 30 / 7
 * day rules, cancel-before-reschedule, permission asked once and stored in
 * settings, and the launch resync.
 *
 * `expo-notifications` is mocked so the scheduler's decisions (what gets
 * scheduled, with which identifier and trigger date) can be asserted; the
 * permission storage runs against the real settings table.
 */

// Test helpers first: the jest.mock factories below reference them, and the
// factories run as soon as the modules under test import the native APIs.
import * as mockFileSystem from '@/test-utils/fake-file-system';
import * as mockSqlite from '@/test-utils/fake-sqlite';

import * as Notifications from 'expo-notifications';

import { SETTING_NOTIFICATION_PERMISSION, setSetting } from '@/data/database';
import type { DocumentRecord } from '@/data/documents';
import { addDays, parseISODate, startOfToday, toISODate } from '@/lib/dates';
import {
  cancelAllReminders,
  cancelDocumentReminders,
  configureReminderChannel,
  ensurePermissionRequested,
  readPermissionState,
  resyncAllReminders,
  scheduleDocumentReminders,
  syncNotificationPermission,
} from '@/lib/reminders';
import { clearFakeStorage } from '@/test-utils/fake-sqlite';

jest.mock('expo-sqlite', () => mockSqlite.createExpoSqliteMock());
jest.mock('expo-file-system', () => mockFileSystem.createExpoFileSystemMock());
jest.mock('expo-notifications', () => ({
  AndroidImportance: { MIN: 1, LOW: 2, DEFAULT: 3, HIGH: 4, MAX: 5 },
  AndroidNotificationVisibility: { DEFAULT: 0, PUBLIC: 1, PRIVATE: 2, SECRET: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'time-interval' },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
  cancelAllScheduledNotificationsAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));

const granted = { granted: true, canAskAgain: false };
const denied = { granted: false, canAskAgain: false };
const promptable = { granted: false, canAskAgain: true };

const FUTURE_EXPIRY = '2030-06-15';

function makeDocument(overrides: Partial<DocumentRecord> = {}): DocumentRecord {
  return {
    id: 'doc-x',
    name: 'Passport',
    category: 'passport',
    expiryDate: FUTURE_EXPIRY,
    remindersEnabled: true,
    createdAt: '2026-01-01',
    ...overrides,
  };
}

/** The 09:00 local trigger the backend builds for an offset. */
function expectedDate(offset: number): Date {
  const iso = addDays(FUTURE_EXPIRY, -offset);
  const day = parseISODate(iso);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 0, 0, 0);
}

function scheduled(): {
  identifier: string;
  trigger: { date: Date; channelId: string };
  content: { title: string };
}[] {
  return jest.mocked(Notifications.scheduleNotificationAsync).mock.calls.map(
    ([request]) => request as never,
  );
}

function cancelledIdentifiers(): string[] {
  return jest
    .mocked(Notifications.cancelScheduledNotificationAsync)
    .mock.calls.map(([identifier]) => identifier);
}

beforeEach(() => {
  clearFakeStorage();
  jest.clearAllMocks();
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(granted as never);
  jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue(granted as never);
  jest.mocked(Notifications.scheduleNotificationAsync).mockResolvedValue(undefined as never);
  jest.mocked(Notifications.cancelScheduledNotificationAsync).mockResolvedValue(undefined as never);
  jest.mocked(Notifications.cancelAllScheduledNotificationsAsync).mockResolvedValue(
    undefined as never,
  );
  jest.mocked(Notifications.setNotificationChannelAsync).mockResolvedValue(undefined as never);
});

describe('permission handling (9.5)', () => {
  test('starts undetermined and asks the device exactly once', async () => {
    expect(readPermissionState()).toBe('undetermined');

    const first = await ensurePermissionRequested();
    expect(first).toBe('granted');
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(readPermissionState()).toBe('granted');

    // Second enable: the stored answer is used — the prompt is never shown again.
    const second = await ensurePermissionRequested();
    expect(second).toBe('granted');
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  test('a denial is stored so the app never asks twice', async () => {
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue(denied as never);
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(denied as never);

    expect(await ensurePermissionRequested()).toBe('denied');
    expect(readPermissionState()).toBe('denied');

    expect(await ensurePermissionRequested()).toBe('denied');
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  test('a prompt that can still be shown again reads as undetermined', async () => {
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue(promptable as never);
    expect(await ensurePermissionRequested()).toBe('undetermined');
    expect(readPermissionState()).toBe('undetermined');
  });

  test('a stored answer is refreshed from the device on later calls', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(denied as never);

    expect(await ensurePermissionRequested()).toBe('denied');
    expect(readPermissionState()).toBe('denied');
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  test('syncing the permission never prompts, so returning from settings is safe', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'denied');
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(granted as never);

    expect(await syncNotificationPermission()).toBe('granted');
    expect(readPermissionState()).toBe('granted');
    expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('scheduleDocumentReminders (9.5)', () => {
  test('cancels the record’s old reminders, then schedules 90 / 30 / 7 at 09:00', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');

    await scheduleDocumentReminders(makeDocument(), true);

    // Cancel-then-reschedule: an edited expiry can never leave stale alerts.
    expect(cancelledIdentifiers()).toEqual([
      'docusafe-doc-x-90',
      'docusafe-doc-x-30',
      'docusafe-doc-x-7',
    ]);

    const requests = scheduled();
    expect(requests).toHaveLength(3);
    expect(requests.map((request) => request.identifier)).toEqual([
      'docusafe-doc-x-90',
      'docusafe-doc-x-30',
      'docusafe-doc-x-7',
    ]);
    expect(requests.map((request) => request.trigger.date)).toEqual([
      expectedDate(90),
      expectedDate(30),
      expectedDate(7),
    ]);
    for (const request of requests) {
      expect(request.trigger.channelId).toBe('docusafe-reminders');
      expect(request.content.title).toMatch(/expires in (90|30|7) days$/);
    }
  });

  test('only future dates are scheduled', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');
    const soonExpiry = toISODate(new Date(startOfToday().getTime() + 60 * 86400000));

    await scheduleDocumentReminders(makeDocument({ expiryDate: soonExpiry }), true);

    // The 90-day date already passed; 30 and 7 are still ahead.
    expect(scheduled().map((request) => request.identifier)).toEqual([
      'docusafe-doc-x-30',
      'docusafe-doc-x-7',
    ]);
  });

  test('an expired document schedules nothing', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');
    const pastExpiry = toISODate(new Date(startOfToday().getTime() - 5 * 86400000));

    await scheduleDocumentReminders(makeDocument({ expiryDate: pastExpiry }), true);

    expect(scheduled()).toHaveLength(0);
    // The stale ones were still cancelled first.
    expect(cancelledIdentifiers()).toHaveLength(3);
  });

  test('the master switch off only clears the record', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');

    await scheduleDocumentReminders(makeDocument(), false);

    expect(cancelledIdentifiers()).toHaveLength(3);
    expect(scheduled()).toHaveLength(0);
  });

  test('a record with its own reminders off only clears the record', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');

    await scheduleDocumentReminders(makeDocument({ remindersEnabled: false }), true);

    expect(cancelledIdentifiers()).toHaveLength(3);
    expect(scheduled()).toHaveLength(0);
  });

  test('a denied permission never blocks the save', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'denied');
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(denied as never);

    await scheduleDocumentReminders(makeDocument(), true);

    expect(cancelledIdentifiers()).toHaveLength(3);
    expect(scheduled()).toHaveLength(0);
    // The save itself was not disturbed.
    expect(readPermissionState()).toBe('denied');
  });

  test('the first save with reminders on asks for permission, then schedules', async () => {
    // Never asked before: the device is still promptable.
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(promptable as never);
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue(granted as never);

    await scheduleDocumentReminders(makeDocument(), true);

    // The prompt appears once, at the moment the user expects a notification.
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(scheduled()).toHaveLength(3);
    expect(readPermissionState()).toBe('granted');
  });
});

describe('resyncAllReminders (9.6 launch / master switch)', () => {
  test('rebuilds the whole schedule from the records', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');

    await resyncAllReminders([makeDocument(), makeDocument({ id: 'doc-y', name: 'Licence' })], true);

    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(scheduled()).toHaveLength(6);
    expect(scheduled().map((request) => request.identifier)).toContain('docusafe-doc-y-7');
  });

  test('switching the master switch off cancels everything', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');

    await resyncAllReminders([makeDocument()], false);

    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(scheduled()).toHaveLength(0);
  });

  test('skips records whose reminders are off', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'granted');

    await resyncAllReminders(
      [makeDocument({ id: 'off', remindersEnabled: false }), makeDocument({ id: 'on' })],
      true,
    );

    expect(scheduled().every((request) => request.identifier.startsWith('docusafe-on-'))).toBe(
      true,
    );
    expect(scheduled()).toHaveLength(3);
  });

  test('without permission it only clears the schedule', async () => {
    setSetting(SETTING_NOTIFICATION_PERMISSION, 'undetermined');
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(promptable as never);

    await resyncAllReminders([makeDocument()], true);

    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
    expect(scheduled()).toHaveLength(0);
  });
});

describe('cancel helpers (9.4 delete / 9.7)', () => {
  test('cancelDocumentReminders clears the three identifiers of one record', async () => {
    await cancelDocumentReminders('doc-z');
    expect(cancelledIdentifiers()).toEqual([
      'docusafe-doc-z-90',
      'docusafe-doc-z-30',
      'docusafe-doc-z-7',
    ]);
  });

  test('cancelAllReminders asks the device to clear everything', async () => {
    await cancelAllReminders();
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalledTimes(1);
  });
});

describe('configureReminderChannel (9.5)', () => {
  test('installs the notification handler and the Android channel', () => {
    configureReminderChannel();
    expect(Notifications.setNotificationHandler).toHaveBeenCalledTimes(1);
    expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      'docusafe-reminders',
      expect.objectContaining({ importance: 4 }),
    );
  });
});
