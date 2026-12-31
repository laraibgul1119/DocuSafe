import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Linking, StyleSheet, Switch, View } from 'react-native';

import { SealBadge } from '@/components/brand/seals';
import { ReminderTimeline } from '@/components/documents/reminder-timeline';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SectionHeading } from '@/components/ui/section-heading';
import { Radius } from '@/constants/theme';
import { useDocuments } from '@/context/documents-context';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, getReminderSchedule } from '@/lib/dates';
import { pressHaptic, successHaptic } from '@/lib/haptics';

export default function ReminderConfirmationScreen() {
  const theme = useTheme();
  const { id, mode } = useLocalSearchParams<{ id: string; mode?: 'new' | 'edit' }>();
  const {
    documents,
    notificationsEnabled,
    notificationPermission,
    refreshNotificationPermission,
    setNotificationsEnabled,
  } = useDocuments();
  const document = documents.find((item) => item.id === id);

  // The save starts the one-time permission prompt in the background. Read
  // the device permission whenever this screen gains focus, so the result of
  // that prompt (or a change made in phone settings) is reflected here.
  useEffect(() => {
    void refreshNotificationPermission();
  }, [refreshNotificationPermission]);

  const close = () => {
    if (mode === 'edit' && router.canGoBack()) {
      router.back();
      return;
    }
    router.dismissAll();
  };

  if (!document) {
    return (
      <Screen scroll edges={['top']}>
        <ScreenHeader title="Reminders" eyebrow="Not found" brand onBack={close} onClose />
        <EmptyState
          icon="notifications-outline"
          title="The record could not be found"
          description="Return to the dashboard to see the documents saved on this phone."
          actionLabel="Back to dashboard"
          onAction={() => router.dismissAll()}
        />
      </Screen>
    );
  }

  const documentRemindersOn = document.remindersEnabled !== false;
  const permissionGranted = notificationPermission === 'granted';
  const permissionBlocked = notificationsEnabled && notificationPermission === 'denied';
  const permissionPending = notificationsEnabled && notificationPermission === 'undetermined';
  const remindersActive = notificationsEnabled && documentRemindersOn && permissionGranted;
  const schedule = getReminderSchedule(document.expiryDate);
  const upcoming = schedule.filter((reminder) => reminder.state === 'scheduled');
  const nextReminder = upcoming[0];

  const title = remindersActive
    ? 'Reminders are set.'
    : !documentRemindersOn
      ? 'Reminders are off.'
      : 'Document saved.';

  const subtitle = !documentRemindersOn
    ? `The record for ${document.name} is safe. Reminders are turned off for this document.`
    : !notificationsEnabled
      ? `The record for ${document.name} is safe. Notifications are off, so its reminders will stay paused.`
      : permissionBlocked
        ? `The record for ${document.name} is safe, but notifications are blocked on this phone. Its reminders will not appear until you allow them in settings.`
        : permissionPending
          ? `The record for ${document.name} is safe. Allow notifications when your phone asks so its reminders can be delivered.`
          : nextReminder
            ? `We will remind you ${nextReminder.offset} days before ${document.name} expires on ${formatDate(document.expiryDate, 'long')}.`
            : `The record for ${document.name} is saved. Its reminder window has already passed.`;

  const permissionTitle = !notificationsEnabled
    ? 'Notifications are off'
    : permissionGranted
      ? 'Notifications are on'
      : permissionBlocked
        ? 'Notifications are blocked'
        : 'Notification permission needed';

  const permissionBody = !notificationsEnabled
    ? 'The document is still saved, but reminders may not appear until you turn them on.'
    : permissionGranted
      ? 'Reminder dates will appear on this phone.'
      : permissionBlocked
        ? 'Your phone is blocking DocuSafe notifications. Reminders stay saved in the app, but they will not appear until you allow them in phone settings.'
        : 'Allow notifications when your phone asks so reminders can appear on this device.';

  const permissionCardWarning = !notificationsEnabled || !permissionGranted;

  return (
    <Screen scroll edges={['top', 'bottom']} contentContainerStyle={styles.content}>
      <ScreenHeader
        title="Saved"
        eyebrow={mode === 'edit' ? 'Record updated' : 'New record'}
        brand
        onBack={close}
        onClose
      />

      <View style={styles.hero}>
        <SealBadge
          icon={remindersActive ? 'checkmark' : 'bookmark-outline'}
          size={126}
          color={remindersActive ? theme.green : theme.heroFg}
          backgroundColor={remindersActive ? theme.greenSoft : theme.neutralSoft}
        />
        <View style={styles.heroCopy}>
          <AppText variant="label" tone="textMuted">
            Saved to this device
          </AppText>
          <AppText variant="displaySmall" style={styles.center}>
            {title}
          </AppText>
          <AppText variant="body" tone="textSecondary" style={styles.center}>
            {subtitle}
          </AppText>
        </View>
      </View>

      <View
        style={[
          styles.permissionCard,
          {
            backgroundColor: permissionCardWarning ? theme.amberSoft : theme.surface,
            borderColor: permissionCardWarning ? theme.amber : theme.border,
          },
        ]}>
        <View style={styles.permissionRow}>
          <View
            style={[
              styles.permissionIcon,
              {
                backgroundColor: permissionCardWarning ? theme.surface : theme.greenSoft,
              },
            ]}>
            <Icon
              name={
                notificationsEnabled && permissionGranted
                  ? 'notifications'
                  : 'notifications-off-outline'
              }
              size={21}
              color={notificationsEnabled && permissionGranted ? theme.green : theme.amber}
            />
          </View>
          <View style={styles.permissionCopy}>
            <AppText variant="subheading">{permissionTitle}</AppText>
            <AppText
              variant="bodySmall"
              color={permissionCardWarning ? theme.amber : theme.textSecondary}>
              {permissionBody}
            </AppText>
          </View>
          <Switch
            accessibilityLabel="Expiry notifications"
            value={notificationsEnabled}
            onValueChange={(value) => {
              pressHaptic();
              setNotificationsEnabled(value);
              if (value) successHaptic();
            }}
            trackColor={{ false: theme.surfaceAlt, true: theme.hero }}
            thumbColor={theme.accent}
            ios_backgroundColor={theme.surfaceAlt}
            // react-native-web only: keeps the ON thumb from falling back to RNW's
            // default teal (#009688); native ignores this prop entirely.
            {...({ activeThumbColor: theme.accent } as object)}
            style={styles.switch}
          />
        </View>
        {permissionBlocked ? (
          <Button
            label="Open phone settings"
            icon="settings-outline"
            iconPosition="left"
            variant="outline"
            compact
            onPress={() => {
              void Linking.openSettings().catch(() => undefined);
            }}
          />
        ) : null}
      </View>

      {!documentRemindersOn ? (
        <View
          style={[
            styles.offCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.offHeader}>
            <Icon name="notifications-off-outline" size={18} color={theme.amber} />
            <View style={styles.offCopy}>
              <AppText variant="subheading">Reminders are off for this document</AppText>
              <AppText variant="bodySmall" tone="textSecondary">
                You can switch them on from the document form, or delete the record if you no
                longer need it.
              </AppText>
            </View>
          </View>
          <Button
            label="Edit reminder settings"
            variant="outline"
            compact
            onPress={() =>
              router.replace({ pathname: '/add-document', params: { id: document.id } })
            }
          />
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeading
          title="Reminder schedule"
          caption={`${upcoming.length} future reminder${upcoming.length === 1 ? '' : 's'}`}
        />
        <View
          style={[
            styles.scheduleCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <ReminderTimeline
            expiryDate={document.expiryDate}
            notificationsEnabled={remindersActive}
            showOffState={!notificationsEnabled}
          />
          <View style={[styles.scheduleNote, { borderTopColor: theme.border }]}>
            <Icon name="information-circle-outline" size={15} color={theme.textMuted} />
            <AppText variant="bodySmall" tone="textMuted" style={styles.scheduleNoteText}>
              Reminders are only scheduled for dates that are still in the future. You can change
              this document any time.
            </AppText>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          label={mode === 'edit' ? 'Back to document' : 'View document'}
          icon="arrow-forward"
          onPress={() => {
            if (mode === 'edit' && router.canGoBack()) {
              router.back();
              return;
            }
            router.replace({ pathname: '/document/[id]', params: { id: document.id } });
          }}
        />
        <Button
          label="Back to dashboard"
          variant="outline"
          onPress={() => router.dismissAll()}
        />
      </View>

      <View style={styles.privacy}>
        <Icon name="shield-checkmark-outline" size={15} color={theme.green} />
        <AppText variant="bodySmall" tone="textMuted" style={styles.privacyText}>
          All records and photos stay on this device. No account data is uploaded.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 4,
    gap: 20,
  },
  hero: {
    alignItems: 'center',
    gap: 18,
    paddingTop: 10,
    paddingBottom: 4,
  },
  heroCopy: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  center: {
    textAlign: 'center',
  },
  permissionCard: {
    gap: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 14,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  permissionIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionCopy: {
    flex: 1,
    gap: 2,
  },
  switch: {
    height: 31,
    width: 51,
  },
  offCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 15,
    gap: 13,
  },
  offHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  offCopy: {
    flex: 1,
    gap: 2,
  },
  section: {
    gap: 10,
  },
  scheduleCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 15,
    gap: 14,
  },
  scheduleNote: {
    borderTopWidth: 1,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  scheduleNoteText: {
    flex: 1,
  },
  actions: {
    gap: 9,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
  },
  privacyText: {
    flexShrink: 1,
  },
});
