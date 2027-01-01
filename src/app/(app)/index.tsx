import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ExpiryHero } from '@/components/documents/expiry-hero';
import { DocumentCard } from '@/components/documents/document-card';
import { BrandLockup } from '@/components/brand/logo';
import { AppText } from '@/components/ui/app-text';
import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { SectionHeading } from '@/components/ui/section-heading';
import { TextField } from '@/components/ui/text-field';
import { Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useDocuments } from '@/context/documents-context';
import { useTheme } from '@/hooks/use-theme';
import { daysUntil, formatWeekdayDate, getExpiryStatus } from '@/lib/dates';
import { pressHaptic } from '@/lib/haptics';

type FilterId = 'all' | 'expiring' | 'expired' | 'valid';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase() || 'DS';
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardScreen() {
  const theme = useTheme();
  const { user } = useAuth();
  const { documents } = useDocuments();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterId>('all');

  const stats = useMemo(() => {
    let expiring = 0;
    let expired = 0;
    let valid = 0;

    for (const document of documents) {
      const status = getExpiryStatus(document.expiryDate);
      if (status.key === 'expired') expired += 1;
      else if (status.key === 'valid') valid += 1;
      else expiring += 1;
    }

    return { expiring, expired, valid };
  }, [documents]);

  const nearest = useMemo(() => {
    const active = documents
      .filter((document) => daysUntil(document.expiryDate) >= 0)
      .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));

    if (active.length > 0) return active[0];

    return [...documents].sort(
      (a, b) => daysUntil(b.expiryDate) - daysUntil(a.expiryDate),
    )[0];
  }, [documents]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return documents
      .filter((document) => {
        const status = getExpiryStatus(document.expiryDate);
        if (filter === 'expiring') {
          if (status.key !== 'soon' && status.key !== 'urgent') return false;
        }
        if (filter === 'expired' && status.key !== 'expired') return false;
        if (filter === 'valid' && status.key !== 'valid') return false;

        if (!query) return true;
        return (
          document.name.toLowerCase().includes(query) ||
          document.category.toLowerCase().includes(query) ||
          document.reference?.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));
  }, [documents, filter, search]);

  const filters: { id: FilterId; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: documents.length },
    { id: 'expiring', label: 'Expiring', count: stats.expiring },
    { id: 'expired', label: 'Expired', count: stats.expired },
    { id: 'valid', label: 'Valid', count: stats.valid },
  ];

  const firstName = user?.name.split(' ')[0] ?? 'there';
  const needsAttention = stats.expiring + stats.expired;
  const hasDocuments = documents.length > 0;

  return (
    <View style={styles.wrap}>
      <Screen scroll contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <BrandLockup compact />
          <View style={styles.topActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View reminders"
              hitSlop={5}
              onPress={() => router.push('/(app)/alerts')}
              style={({ pressed }) => [
                styles.bell,
                { backgroundColor: theme.surface, borderColor: theme.border },
                pressed && styles.pressed,
              ]}>
              <Icon name="notifications-outline" size={19} color={theme.text} />
              {needsAttention > 0 ? (
                <View style={[styles.bellDot, { backgroundColor: theme.accent }]} />
              ) : null}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              hitSlop={5}
              onPress={() => router.push('/(app)/profile')}
              style={({ pressed }) => [
                styles.avatar,
                { backgroundColor: theme.hero },
                pressed && styles.pressed,
              ]}>
              <AppText variant="captionStrong" color={theme.onHero} style={styles.avatarText}>
                {initials(user?.name ?? 'DocuSafe')}
              </AppText>
            </Pressable>
          </View>
        </View>

        <View style={styles.greeting}>
          <AppText variant="label" tone="textMuted">
            {formatWeekdayDate()}
          </AppText>
          <AppText variant="displaySmall">
            {greeting()}, {firstName}.
          </AppText>
          <View style={styles.attentionRow}>
            <View
              style={[
                styles.attentionDot,
                {
                  backgroundColor:
                    needsAttention > 0 ? theme.amber : theme.green,
                },
              ]}
            />
            <AppText variant="bodySmall" tone="textSecondary">
              {needsAttention > 0
                ? `${needsAttention} ${needsAttention === 1 ? 'document needs' : 'documents need'} attention.`
                : 'Everything is up to date.'}
            </AppText>
          </View>
        </View>

        <ExpiryHero
          document={nearest}
          onPress={() =>
            nearest && router.push({ pathname: '/document/[id]', params: { id: nearest.id } })
          }
          onAdd={() => router.push('/add-document')}
        />

        {hasDocuments ? (
          <View
            style={[
              styles.stats,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Stat value={documents.length} label="Tracked" />
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <Stat value={stats.expiring} label="Expiring" color={theme.amber} />
            <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
            <Stat value={stats.expired} label="Expired" color={theme.red} />
          </View>
        ) : null}

        {hasDocuments ? (
          <>
            <TextField
              icon="search-outline"
              value={search}
              onChangeText={setSearch}
              placeholder="Search by name or reference"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}>
              {filters.map((item) => {
                const active = filter === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      pressHaptic();
                      setFilter(item.id);
                    }}
                    style={({ pressed }) => [
                      styles.filter,
                      {
                        backgroundColor: active ? theme.hero : theme.surface,
                        borderColor: active ? theme.hero : theme.border,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <AppText
                      variant="captionStrong"
                      color={active ? theme.onHero : theme.textSecondary}>
                      {item.label}
                    </AppText>
                    <View
                      style={[
                        styles.filterCount,
                        {
                          backgroundColor: active
                            ? 'rgba(247,244,232,0.14)'
                            : theme.neutralSoft,
                        },
                      ]}>
                      <AppText
                        variant="captionStrong"
                        color={active ? theme.onHero : theme.textMuted}
                        style={styles.filterCountText}>
                        {item.count}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>

            <SectionHeading
              title="Your documents"
              caption={`${filtered.length} shown · nearest expiry first`}
            />

            <View style={styles.list}>
              {filtered.length > 0 ? (
                filtered.map((document) => (
                  <DocumentCard
                    key={document.id}
                    document={document}
                    onPress={() =>
                      router.push({
                        pathname: '/document/[id]',
                        params: { id: document.id },
                      })
                    }
                  />
                ))
              ) : (
                <EmptyState
                  icon="search-outline"
                  title="Nothing matches that filter"
                  description="Try another search, or clear the filter to see every record."
                  actionLabel="Clear filters"
                  onAction={() => {
                    setSearch('');
                    setFilter('all');
                  }}
                />
              )}
            </View>
          </>
        ) : null}
      </Screen>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a document"
        onPress={() => {
          pressHaptic();
          router.push('/add-document');
        }}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: theme.accent,
            opacity: pressed ? 0.82 : 1,
            transform: [{ scale: pressed ? 0.96 : 1 }],
          },
        ]}>
        <Icon name="add" size={28} color={theme.onAccent} />
      </Pressable>
    </View>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color?: string }) {
  const theme = useTheme();

  return (
    <View style={styles.stat}>
      <AppText variant="title" color={color ?? theme.text} style={styles.statValue}>
        {value}
      </AppText>
      <AppText variant="label" tone="textMuted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  content: {
    paddingTop: 8,
    paddingBottom: 104,
    gap: 18,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  bell: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  bellDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    letterSpacing: 0.3,
  },
  greeting: {
    gap: 5,
    marginTop: 2,
  },
  attentionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 2,
  },
  attentionDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingVertical: 14,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 1,
  },
  statValue: {
    fontSize: 24,
    lineHeight: 29,
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  filterRow: {
    gap: 8,
    paddingRight: 8,
  },
  filter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 7,
    paddingVertical: 8,
    minHeight: 44,
  },
  filterCount: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  filterCountText: {
    fontSize: 10,
  },
  list: {
    gap: 9,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 18,
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  pressed: {
    opacity: 0.68,
  },
});
