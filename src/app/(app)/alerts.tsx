import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/logo';
import { DecorativeSeal } from '@/components/brand/seals';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { SectionHeading } from '@/components/ui/section-heading';
import { SwitchRow } from '@/components/ui/switch-row';
import { HeroStatusColors, Radius } from '@/constants/theme';
import { getCategory } from '@/data/categories';
import type { DocumentRecord } from '@/data/documents';
import { useDocuments } from '@/context/documents-context';
import { useTheme } from '@/hooks/use-theme';
import {
  MONTHS_SHORT,
  formatDate,
  formatWeekdayDate,
  getReminderSchedule,
  parseISODate,
} from '@/lib/dates';
import { pressHaptic } from '@/lib/haptics';
import type { ScheduledReminder } from '@/lib/dates';

type ReminderItem = {
  key: string;
  document: DocumentRecord;
  reminder: ScheduledReminder;
};

function DateBadge({ date }: { date: string }) {
  const theme = useTheme();
  const parsed = parseISODate(date);

  return (
    <View style={[styles.dateBadge, { backgroundColor: theme.neutralSoft }]}>
      <AppText variant="title" style={styles.dateDay}>
        {parsed.getDate()}
      </AppText>
      <AppText variant="label" tone="textMuted" style={styles.dateMonth}>
        {MONTHS_SHORT[parsed.getMonth()]}
      </AppText>
    </View>
  );
}

function ReminderRow({
  item,
  paused,
  pausedLabel,
}: {
  item: ReminderItem;
  paused: boolean;
  pausedLabel: string;
}) {
  const theme = useTheme();
  const category = getCategory(item.document.category);
  const stateColor = paused ? theme.amber : theme.green;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        pressHaptic();
        router.push({ pathname: '/document/[id]', params: { id: item.document.id } });
      }}
      style={({ pressed }) => [
        styles.reminderRow,
        { backgroundColor: theme.surface, borderColor: theme.border },
        pressed && styles.pressed,
      ]}>
      <DateBadge date={item.reminder.date} />

      <View style={styles.reminderCopy}>
        <View style={styles.reminderTitleRow}>
          <AppText variant="subheading" numberOfLines={1} style={styles.reminderName}>
            {item.document.name}
          </AppText>
          <View style={[styles.stateDot, { backgroundColor: stateColor }]} />
        </View>
        <AppText variant="bodySmall" tone="textSecondary" numberOfLines={1}>
          {item.reminder.offset}-day reminder · {category.shortLabel}
        </AppText>
        <AppText variant="captionStrong" color={stateColor} numberOfLines={1}>
          {paused ? pausedLabel : formatDate(item.reminder.date, 'long')}
        </AppText>
      </View>

      <Icon name="chevron-forward" size={16} color={theme.textMuted} />
    </Pressable>
  );
}

export default function AlertsScreen() {
  const theme = useTheme();
  const {
    documents,
    notificationsEnabled,
    notificationPermission,
    refreshNotificationPermission,
    setNotificationsEnabled,
  } = useDocuments();

  useEffect(() => {
    void refreshNotificationPermission();
  }, [refreshNotificationPermission]);

  const permissionGranted = notificationPermission === 'granted';
  const permissionBlocked = notificationPermission === 'denied';
  const notificationsReady = notificationsEnabled && permissionGranted;
  const pausedLabel = notificationsEnabled
    ? 'Paused until notifications are allowed'
    : 'Paused until notifications are on';
  const nextStatusLabel = !notificationsEnabled
    ? 'Paused'
    : permissionGranted
      ? 'On schedule'
      : permissionBlocked
        ? 'Permission blocked'
        : 'Permission needed';
  const permissionNote = !notificationsEnabled
    ? 'Notifications are off. Reminder dates are still saved, but they will stay paused until you turn them back on.'
    : permissionBlocked
      ? 'Your phone is blocking DocuSafe notifications. Reminder dates are still saved, but they will stay paused until you allow notifications in phone settings.'
      : 'Allow notifications when your phone asks. Reminder dates are still saved, but they will stay paused until permission is granted.';

  const { upcoming, sent, next } = useMemo(() => {
    const all: ReminderItem[] = [];

    for (const document of documents) {
      if (document.remindersEnabled === false) continue;
      for (const reminder of getReminderSchedule(document.expiryDate)) {
        all.push({
          key: `${document.id}-${reminder.offset}`,
          document,
          reminder,
        });
      }
    }

    const upcomingItems = all
      .filter((item) => item.reminder.state === 'scheduled')
      .sort((a, b) => a.reminder.daysAway - b.reminder.daysAway);

    const sentItems = all
      .filter((item) => item.reminder.state === 'sent')
      .sort((a, b) => b.reminder.daysAway - a.reminder.daysAway)
      .slice(0, 4);

    return {
      upcoming: upcomingItems,
      sent: sentItems,
      next: upcomingItems[0],
    };
  }, [documents]);

  const groups: { label: string; items: ReminderItem[] }[] = [
    {
      label: 'This week',
      items: upcoming.filter((item) => item.reminder.daysAway <= 7),
    },
    {
      label: 'This month',
      items: upcoming.filter(
        (item) => item.reminder.daysAway > 7 && item.reminder.daysAway <= 31,
      ),
    },
    {
      label: 'Later',
      items: upcoming.filter((item) => item.reminder.daysAway > 31),
    },
  ].filter((group) => group.items.length > 0);

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <BrandLockup compact />

      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <AppText variant="label" tone="textMuted">
            {formatWeekdayDate()}
          </AppText>
          <AppText variant="displaySmall">Reminders</AppText>
          <AppText variant="bodySmall" tone="textSecondary">
            Set once, then let DocuSafe hold the dates.
          </AppText>
        </View>
        <View style={[styles.headerIcon, { backgroundColor: theme.neutralSoft }]}>
          <Icon name="notifications-outline" size={22} color={theme.heroFg} />
        </View>
      </View>

      <LinearGradient
        colors={[theme.hero, theme.heroDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.nextCard}>
        <DecorativeSeal size={170} style={styles.nextSeal} opacity={0.16} />
        <View style={styles.nextTop}>
          <AppText variant="label" color={theme.onHeroMuted}>
            Next reminder
          </AppText>
          <View style={styles.nextStatus}>
            <View
              style={[
                styles.nextDot,
                { backgroundColor: notificationsReady ? theme.onHero : HeroStatusColors.soon },
              ]}
            />
            <AppText variant="caption" color={theme.onHeroMuted}>
              {nextStatusLabel}
            </AppText>
          </View>
        </View>

        {next ? (
          <>
            <AppText variant="title" color={theme.onHero} numberOfLines={2}>
              {next.document.name}
            </AppText>
            <View style={styles.nextBottom}>
              <View style={styles.nextInfo}>
                <Icon name="calendar-outline" size={15} color={theme.onHeroMuted} />
                <AppText variant="bodySmall" color={theme.onHeroMuted}>
                  {formatDate(next.reminder.date, 'long')} · {next.reminder.offset}-day reminder
                </AppText>
              </View>
              <View style={[styles.nextBadge, { backgroundColor: 'rgba(247,244,232,0.14)' }]}>
                <AppText variant="captionStrong" color={theme.onHero}>
                  {next.reminder.daysAway === 0
                    ? 'Today'
                    : `In ${next.reminder.daysAway} day${next.reminder.daysAway === 1 ? '' : 's'}`}
                </AppText>
              </View>
            </View>
          </>
        ) : (
          <>
            <AppText variant="title" color={theme.onHero}>
              Nothing scheduled ahead
            </AppText>
            <AppText variant="bodySmall" color={theme.onHeroMuted}>
              Add a document with a future expiry date and its reminder dates will appear here.
            </AppText>
          </>
        )}
      </LinearGradient>

      <View
        style={[
          styles.settingsCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        <SwitchRow
          icon="notifications-outline"
          title="Expiry notifications"
          description="Alert me 90, 30 and 7 days before each document expires."
          value={notificationsEnabled}
          onValueChange={setNotificationsEnabled}
        />
        {!notificationsReady ? (
          <View style={[styles.offNoteWrap, { backgroundColor: theme.amberSoft }]}>
            <View style={styles.offNote}>
              <Icon name="notifications-off-outline" size={16} color={theme.amber} />
              <AppText variant="bodySmall" color={theme.amber} style={styles.offText}>
                {permissionNote}
              </AppText>
            </View>
            {notificationsEnabled && permissionBlocked ? (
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
        ) : (
          <View style={[styles.rhythm, { borderTopColor: theme.border }]}>
            {[
              { days: '90', label: 'early notice' },
              { days: '30', label: 'start preparing' },
              { days: '7', label: 'final reminder' },
            ].map((item) => (
              <View key={item.days} style={styles.rhythmItem}>
                <AppText variant="title" color={theme.heroFg} style={styles.rhythmDays}>
                  {item.days}
                </AppText>
                <AppText variant="caption" tone="textMuted" style={styles.center}>
                  days · {item.label}
                </AppText>
              </View>
            ))}
          </View>
        )}
      </View>

      {upcoming.length > 0 ? (
        <>
          <SectionHeading
            title="Upcoming"
            caption={`${upcoming.length} reminder${upcoming.length === 1 ? '' : 's'} ahead`}
          />
          <View style={styles.groups}>
            {groups.map((group) => (
              <View key={group.label} style={styles.group}>
                <AppText variant="label" tone="textMuted">
                  {group.label}
                </AppText>
                <View style={styles.groupItems}>
                  {group.items.map((item) => (
                    <ReminderRow
                      key={item.key}
                      item={item}
                      paused={!notificationsReady}
                      pausedLabel={pausedLabel}
                    />
                  ))}
                </View>
              </View>
            ))}
          </View>
        </>
      ) : (
        <EmptyState
          icon="notifications-outline"
          title="No reminders ahead"
          description="Once you save a document with a future expiry date, its 90, 30 and 7-day reminders will appear here."
          actionLabel="Add a document"
          onAction={() => router.push('/add-document')}
        />
      )}

      {sent.length > 0 ? (
        <View style={styles.section}>
          <SectionHeading
            title={notificationsReady ? 'Recently sent' : 'Past reminder dates'}
            caption={
              notificationsReady ? 'Reminder dates already passed' : 'These dates have passed'
            }
          />
          <View
            style={[
              styles.sentCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            {sent.map((item, index) => (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/document/[id]', params: { id: item.document.id } })
                }
                style={({ pressed }) => [
                  styles.sentRow,
                  index < sent.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: theme.border,
                  },
                  pressed && styles.pressed,
                ]}>
                <View
                  style={[
                    styles.sentIcon,
                    {
                      backgroundColor: notificationsReady ? theme.greenSoft : theme.neutralSoft,
                    },
                  ]}>
                  <Icon
                    name={notificationsReady ? 'checkmark' : 'time-outline'}
                    size={13}
                    color={notificationsReady ? theme.green : theme.textMuted}
                  />
                </View>
                <View style={styles.sentCopy}>
                  <AppText variant="bodySmall" numberOfLines={1}>
                    {item.reminder.offset}-day reminder · {item.document.name}
                  </AppText>
                  <AppText variant="caption" tone="textMuted">
                    {formatDate(item.reminder.date, 'long')}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.footerNote}>
        <Icon name="phone-portrait-outline" size={15} color={theme.textMuted} />
        <AppText variant="bodySmall" tone="textMuted" style={styles.footerText}>
          Reminder dates are calculated on this phone. No reminder service or server is involved.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 8,
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextCard: {
    borderRadius: Radius.xl,
    padding: 19,
    gap: 10,
    overflow: 'hidden',
    minHeight: 158,
  },
  nextSeal: {
    position: 'absolute',
    right: -76,
    top: -55,
  },
  nextTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  nextStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nextDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  nextBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 2,
  },
  nextInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  nextBadge: {
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  settingsCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 15,
  },
  offNoteWrap: {
    borderRadius: Radius.sm,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  offNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  offText: {
    flex: 1,
  },
  rhythm: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 14,
    gap: 8,
  },
  rhythmItem: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  rhythmDays: {
    fontSize: 22,
    lineHeight: 27,
  },
  center: {
    textAlign: 'center',
  },
  groups: {
    gap: 17,
  },
  group: {
    gap: 7,
  },
  groupItems: {
    gap: 8,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: 11,
  },
  dateBadge: {
    width: 50,
    height: 56,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: {
    fontSize: 20,
    lineHeight: 23,
  },
  dateMonth: {
    fontSize: 10,
    letterSpacing: 1,
  },
  reminderCopy: {
    flex: 1,
    gap: 1,
  },
  reminderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reminderName: {
    flex: 1,
  },
  stateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  section: {
    gap: 9,
  },
  sentCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  sentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  sentIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sentCopy: {
    flex: 1,
    gap: 1,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingTop: 2,
  },
  footerText: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.68,
  },
});
