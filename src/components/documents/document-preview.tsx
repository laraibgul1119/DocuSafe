import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { getCategory } from '@/data/categories';
import type { DocumentRecord } from '@/data/documents';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { withAlpha } from '@/lib/color';
import { formatDate } from '@/lib/dates';

type DocumentPreviewProps = {
  document: DocumentRecord;
  holder: string;
};

export function DocumentPreview({ document, holder }: DocumentPreviewProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const category = getCategory(document.category);
  const isDark = scheme === 'dark';

  return (
    <LinearGradient
      colors={[
        theme.surfaceElevated,
        withAlpha(category.tint, isDark ? 0.24 : 0.12),
        withAlpha(category.tint, isDark ? 0.1 : 0.04),
      ]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, { borderColor: theme.borderStrong }]}>
      <View style={[styles.watermark, { borderColor: withAlpha(category.tint, 0.18) }]} />
      <View style={[styles.watermarkInner, { borderColor: withAlpha(category.tint, 0.12) }]} />

      <View style={styles.topRow}>
        <View style={styles.topCopy}>
          <AppText variant="label" tone="textMuted">
            DocuSafe record
          </AppText>
          <AppText variant="mono" color={category.tint} style={styles.category}>
            {category.label.toUpperCase()}
          </AppText>
        </View>

        <View style={[styles.categorySeal, { backgroundColor: withAlpha(category.tint, 0.12) }]}>
          <Icon name={category.icon} size={21} color={category.tint} />
        </View>
      </View>

      <View style={styles.main}>
        <AppText variant="title" numberOfLines={1} style={styles.name}>
          {document.name}
        </AppText>
        <View style={styles.referenceRow}>
          <AppText variant="label" tone="textMuted">
            Reference
          </AppText>
          <AppText variant="mono" tone="textSecondary" numberOfLines={1} style={styles.reference}>
            {document.reference ?? 'DS-000000'}
          </AppText>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.bottomCell}>
          <AppText variant="label" tone="textMuted">
            Holder
          </AppText>
          <AppText variant="captionStrong" numberOfLines={1}>
            {holder.toUpperCase()}
          </AppText>
        </View>
        <View style={[styles.bottomCell, styles.alignEnd]}>
          <AppText variant="label" tone="textMuted">
            Valid until
          </AppText>
          <AppText variant="captionStrong" color={category.tint} numberOfLines={1}>
            {formatDate(document.expiryDate, 'long')}
          </AppText>
        </View>
      </View>

      <View style={[styles.mrz, { borderTopColor: theme.border }]}>
        <AppText variant="mono" tone="textMuted" numberOfLines={1} style={styles.mrzText}>
          {`P<PAK${(document.reference ?? 'DS000000').replace(/[^A-Z0-9]/g, '')}<<<<<<<<<<<<<`}
        </AppText>
        <AppText variant="mono" tone="textMuted" numberOfLines={1} style={styles.mrzText}>
          {`${holder.replace(/\s+/g, '<').toUpperCase()}<<<<<<<<<<<<<<<<<<<<`}
        </AppText>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    aspectRatio: 1.58,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: 18,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 1,
    right: -70,
    top: -60,
  },
  watermarkInner: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 1,
    right: -40,
    top: -30,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  topCopy: {
    gap: 2,
  },
  category: {
    fontSize: 10,
    letterSpacing: 1,
  },
  categorySeal: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: {
    gap: 6,
  },
  name: {
    fontSize: 27,
    lineHeight: 32,
  },
  referenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reference: {
    flexShrink: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  bottomCell: {
    gap: 2,
    flexShrink: 1,
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  mrz: {
    borderTopWidth: 1,
    paddingTop: 8,
    gap: 1,
  },
  mrzText: {
    opacity: 0.55,
    fontSize: 8,
    lineHeight: 10,
    letterSpacing: 1.1,
  },
});
