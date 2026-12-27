import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, getReminderSchedule, type ScheduledReminder } from '@/lib/dates';

type ReminderTimelineProps = {
  expiryDate: string;
  notificationsEnabled?: boolean;
  showOffState?: boolean;
};

function relativeText(reminder: ScheduledReminder): string {
  if (reminder.daysAway === 0) return 'Today';
  if (reminder.daysAway > 0) return `In ${reminder.daysAway} day${reminder.daysAway === 1 ? '' : 's'}`;
  const days = Math.abs(reminder.daysAway);
  return `Sent ${days} day${days === 1 ? '' : 's'} ago`;
}

export function ReminderTimeline({
  expiryDate,
  notificationsEnabled = true,
  showOffState = false,
}: ReminderTimelineProps) {
  const theme = useTheme();
  const reminders = getReminderSchedule(expiryDate);

  return (
    <View style={styles.list}>
      {reminders.map((reminder, index) => {
        const scheduled = reminder.state === 'scheduled';
        const active = scheduled && notificationsEnabled;
        const accent = active ? theme.green : scheduled ? theme.amber : theme.textMuted;
        const backgroundColor = active ? theme.greenSoft : scheduled ? theme.amberSoft : theme.neutralSoft;

        return (
          <View key={reminder.offset} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: accent }]} />
              {index < reminders.length - 1 ? (
                <View style={[styles.line, { backgroundColor: theme.border }]} />
              ) : null}
            </View>

            <View style={styles.content}>
              <View style={styles.titleRow}>
                <AppText variant="subheading">
                  {reminder.offset}-day reminder
                </AppText>
                <View style={[styles.state, { backgroundColor }]}>
                  <Icon
                    name={scheduled ? (active ? 'calendar-outline' : 'notifications-off-outline') : 'checkmark'}
                    size={12}
                    color={accent}
                  />
                  <AppText variant="captionStrong" color={accent} style={styles.stateText}>
                    {scheduled ? (notificationsEnabled ? 'Scheduled' : 'Paused') : 'Sent'}
                  </AppText>
                </View>
              </View>
              <AppText variant="bodySmall" tone="textSecondary">
                {formatDate(reminder.date, 'long')} · {relativeText(reminder)}
              </AppText>
            </View>
          </View>
        );
      })}

      {showOffState && !notificationsEnabled ? (
        <View style={[styles.offNote, { backgroundColor: theme.amberSoft }]}>
          <Icon name="notifications-off-outline" size={16} color={theme.amber} />
          <AppText variant="bodySmall" color={theme.amber} style={styles.offText}>
            Notifications are off. These reminders are saved but will stay paused until you turn
            them on.
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rail: {
    width: 14,
    alignItems: 'center',
    paddingTop: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  line: {
    width: 1,
    flex: 1,
    marginTop: 0,
    marginBottom: -5,
  },
  content: {
    flex: 1,
    paddingBottom: 20,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    rowGap: 4,
  },
  state: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  stateText: {
    fontSize: 10,
    lineHeight: 13,
  },
  offNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: Radius.sm,
    padding: 12,
    marginTop: 2,
  },
  offText: {
    flex: 1,
  },
});
