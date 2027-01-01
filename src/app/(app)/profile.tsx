import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/logo';
import { DecorativeSeal } from '@/components/brand/seals';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { SectionHeading } from '@/components/ui/section-heading';
import { SwitchRow } from '@/components/ui/switch-row';
import { Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useDocuments } from '@/context/documents-context';
import { useTheme } from '@/hooks/use-theme';
import { getExpiryStatus } from '@/lib/dates';
import type { IconName } from '@/lib/icons';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase() || 'DS';
}

export default function ProfileScreen() {
  const theme = useTheme();
  const { user, signOut } = useAuth();
  const { documents, notificationsEnabled, setNotificationsEnabled } = useDocuments();

  const expiring = documents.filter((document) => {
    const status = getExpiryStatus(document.expiryDate);
    return status.key === 'soon' || status.key === 'urgent';
  }).length;
  const expired = documents.filter(
    (document) => getExpiryStatus(document.expiryDate).key === 'expired',
  ).length;
  const withPhotos = documents.filter((document) => document.imageAttached).length;

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <BrandLockup compact />

      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <AppText variant="label" tone="textMuted">
            Your account
          </AppText>
          <AppText variant="displaySmall">Profile</AppText>
        </View>
        <View style={[styles.headerIcon, { backgroundColor: theme.neutralSoft }]}>
          <Icon name="person-outline" size={22} color={theme.heroFg} />
        </View>
      </View>

      <LinearGradient
        colors={[theme.hero, theme.heroDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.accountCard}>
        <DecorativeSeal size={200} style={styles.accountSeal} opacity={0.14} />

        <View style={styles.accountTop}>
          <View style={styles.avatar}>
            <AppText variant="title" color={theme.onHero} style={styles.avatarText}>
              {initials(user?.name ?? 'DocuSafe')}
            </AppText>
          </View>
          <View style={styles.identity}>
            <AppText
              variant="title"
              color={theme.onHero}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.72}>
              {user?.name ?? 'Document owner'}
            </AppText>
            <AppText
              variant="bodySmall"
              color={theme.onHeroMuted}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}>
              {user?.email ?? 'On this device'}
            </AppText>
          </View>
          <View style={styles.localChip}>
            <Icon name="lock-closed" size={11} color={theme.onHeroMuted} />
            <AppText variant="label" color={theme.onHeroMuted} style={styles.localText}>
              Local
            </AppText>
          </View>
        </View>

        <View style={[styles.accountDivider, { backgroundColor: 'rgba(247,244,232,0.14)' }]} />

        <View style={styles.statsRow}>
          <HeroStat value={documents.length} label="Tracked" />
          <View style={[styles.statDivider, { backgroundColor: 'rgba(247,244,232,0.14)' }]} />
          <HeroStat value={expiring} label="Expiring" />
          <View style={[styles.statDivider, { backgroundColor: 'rgba(247,244,232,0.14)' }]} />
          <HeroStat value={expired} label="Expired" />
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <SectionHeading title="Preferences" />
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <SwitchRow
            icon="notifications-outline"
            title="Expiry notifications"
            description="Remind me 90, 30 and 7 days before expiry."
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <SettingRow
            icon="calendar-outline"
            title="Reminder rhythm"
            description="Only future reminder dates are scheduled."
            value="90 · 30 · 7 days"
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <SettingRow
            icon="phone-portrait-outline"
            title="Storage"
            description="Records stay on this device. No cloud backup."
            value={`${documents.length} ${documents.length === 1 ? 'record' : 'records'}`}
          />
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeading title="Your vault" />
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <SettingRow
            icon="images-outline"
            title="Document photos"
            description="Stored locally with their records."
            value={`${withPhotos} attached`}
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <SettingRow
            icon="shield-checkmark-outline"
            title="Privacy"
            description="No accounts, analytics or uploads leave the phone."
            value="Offline"
          />
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <SettingRow
            icon="information-circle-outline"
            title="About DocuSafe"
            description="BSSE 2024 individual project · Punjab University"
            value="v1.0.0"
          />
        </View>
      </View>

      <View
        style={[
          styles.localNote,
          { backgroundColor: theme.neutralSoft, borderColor: theme.border },
        ]}>
        <View style={[styles.localNoteIcon, { backgroundColor: theme.surface }]}>
          <Icon name="cloud-offline-outline" size={19} color={theme.heroFg} />
        </View>
        <View style={styles.localNoteCopy}>
          <AppText variant="subheading">Private by design</AppText>
          <AppText variant="bodySmall" tone="textSecondary">
            Your records and document photos are stored on this phone only. Nothing is ever
            uploaded to a server.
          </AppText>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          label="Sign out"
          variant="outline"
          icon="log-out-outline"
          iconPosition="left"
          onPress={() => {
            signOut();
            router.replace('/(auth)/login');
          }}
        />
        <AppText variant="caption" tone="textMuted" style={styles.signOutNote}>
          Signing out does not delete the documents stored on this phone.
        </AppText>
      </View>

      <AppText variant="label" tone="textMuted" style={styles.version}>
        DocuSafe · BSEF24M004
      </AppText>
    </Screen>
  );
}

function HeroStat({ value, label }: { value: number; label: string }) {
  const theme = useTheme();

  return (
    <View style={styles.heroStat}>
      <AppText variant="title" color={theme.onHero} style={styles.heroStatValue}>
        {value}
      </AppText>
      <AppText variant="label" color={theme.onHeroMuted} style={styles.heroStatLabel}>
        {label}
      </AppText>
    </View>
  );
}

function SettingRow({
  icon,
  title,
  description,
  value,
}: {
  icon: IconName;
  title: string;
  description: string;
  value: string;
}) {
  const theme = useTheme();

  return (
    <View style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: theme.neutralSoft }]}>
        <Icon name={icon} size={19} color={theme.textSecondary} />
      </View>
      <View style={styles.settingCopy}>
        <AppText variant="subheading">{title}</AppText>
        <AppText variant="bodySmall" tone="textSecondary">
          {description}
        </AppText>
      </View>
      <AppText variant="captionStrong" tone="textSecondary" style={styles.settingValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 8,
    paddingBottom: 30,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: {
    gap: 3,
  },
  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountCard: {
    borderRadius: Radius.xl,
    padding: 19,
    gap: 16,
    overflow: 'hidden',
  },
  accountSeal: {
    position: 'absolute',
    right: -84,
    top: -66,
  },
  accountTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 1,
    borderColor: 'rgba(247,244,232,0.25)',
    backgroundColor: 'rgba(247,244,232,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
  },
  identity: {
    flex: 1,
    gap: 2,
  },
  localChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(247,244,232,0.2)',
    borderRadius: Radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  localText: {
    fontSize: 10,
  },
  accountDivider: {
    height: 1,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroStat: {
    flex: 1,
    alignItems: 'center',
    gap: 0,
  },
  heroStatValue: {
    fontSize: 24,
    lineHeight: 29,
  },
  heroStatLabel: {
    fontSize: 10,
  },
  statDivider: {
    width: 1,
    height: 26,
  },
  section: {
    gap: 9,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 15,
  },
  divider: {
    height: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingCopy: {
    flex: 1,
    gap: 2,
  },
  settingValue: {
    maxWidth: 120,
    textAlign: 'right',
  },
  localNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 15,
  },
  localNoteIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  localNoteCopy: {
    flex: 1,
    gap: 2,
  },
  actions: {
    gap: 8,
    paddingTop: 2,
  },
  signOutNote: {
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  version: {
    textAlign: 'center',
    paddingTop: 6,
  },
});
