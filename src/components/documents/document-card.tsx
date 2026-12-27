import { Pressable, StyleSheet, View } from 'react-native';

import { DocumentThumb } from '@/components/documents/document-thumb';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { StatusPill, statusColor } from '@/components/ui/status-pill';
import { Radius } from '@/constants/theme';
import { getCategory } from '@/data/categories';
import type { DocumentRecord } from '@/data/documents';
import { useTheme } from '@/hooks/use-theme';
import { pressHaptic } from '@/lib/haptics';
import { formatDate, getExpiryStatus } from '@/lib/dates';

type DocumentCardProps = {
  document: DocumentRecord;
  onPress: () => void;
};

export function DocumentCard({ document, onPress }: DocumentCardProps) {
  const theme = useTheme();
  const category = getCategory(document.category);
  const status = getExpiryStatus(document.expiryDate);
  const accent = statusColor(theme, status.key);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${document.name}, ${status.description}`}
      onPress={() => {
        pressHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed ? 0.78 : 1,
          transform: [{ scale: pressed ? 0.995 : 1 }],
        },
      ]}>
      <DocumentThumb category={document.category} />

      <View style={styles.content}>
        <View style={styles.titleRow}>
          <AppText variant="subheading" numberOfLines={1} style={styles.name}>
            {document.name}
          </AppText>
          <StatusPill status={status.key} label={status.key === 'urgent' ? 'Renew' : undefined} compact />
        </View>

        <AppText variant="bodySmall" tone="textSecondary" numberOfLines={1}>
          {category.shortLabel} · Expires {formatDate(document.expiryDate)}
        </AppText>

        <View style={styles.metaRow}>
          <View style={[styles.dot, { backgroundColor: accent }]} />
          <AppText variant="captionStrong" color={accent} numberOfLines={1} style={styles.metaText}>
            {status.description}
          </AppText>
        </View>
      </View>

      <View style={[styles.chevron, { backgroundColor: theme.neutralSoft }]}>
        <Icon name="chevron-forward" size={16} color={theme.textSecondary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    padding: 12,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  content: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  metaText: {
    flexShrink: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  chevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
