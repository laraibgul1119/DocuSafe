import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';

import { ExpiryRing } from '@/components/documents/expiry-ring';
import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { StatusPill } from '@/components/ui/status-pill';
import { Radius } from '@/constants/theme';
import { getCategory } from '@/data/categories';
import type { DocumentRecord } from '@/data/documents';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, getExpiryStatus } from '@/lib/dates';
import { pressHaptic } from '@/lib/haptics';

type ExpiryHeroProps = {
  document?: DocumentRecord;
  onPress?: () => void;
  onAdd?: () => void;
};

export function ExpiryHero({ document, onPress, onAdd }: ExpiryHeroProps) {
  const theme = useTheme();

  if (!document) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add your first document"
        onPress={onAdd}
        style={({ pressed }) => [{ opacity: pressed ? 0.9 : 1 }]}>
        <LinearGradient
          colors={[theme.hero, theme.heroDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, styles.emptyCard]}>
          <View style={styles.emptyIcon}>
            <Icon name="documents-outline" size={28} color={theme.onHero} />
          </View>
          <AppText variant="displaySmall" color={theme.onHero}>
            Your vault is ready.
          </AppText>
          <AppText variant="body" color={theme.onHeroMuted}>
            Add your first document and we will keep an eye on the expiry date.
          </AppText>
          <View style={styles.emptyCta}>
            <AppText variant="captionStrong" color={theme.onHero}>
              Add a document
            </AppText>
            <Icon name="arrow-forward" size={15} color={theme.onHero} />
          </View>
        </LinearGradient>
      </Pressable>
    );
  }

  const category = getCategory(document.category);
  const status = getExpiryStatus(document.expiryDate);
  const footerText =
    status.key === 'expired'
      ? 'This document has expired.'
      : `Renew before ${formatDate(document.expiryDate, 'long')}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${document.name}, ${status.description}`}
      onPress={() => {
        pressHaptic();
        onPress?.();
      }}
      style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1 }]}>
      <LinearGradient
        colors={[theme.hero, theme.heroDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}>
        <View style={styles.halo} pointerEvents="none" />
        <View style={styles.haloSmall} pointerEvents="none" />

        <View style={styles.topRow}>
          <StatusPill status={status.key} onDark />
          <AppText variant="mono" color={theme.onHeroMuted} numberOfLines={1}>
            {document.reference ?? 'DS-000000'}
          </AppText>
        </View>

        <View style={styles.mainRow}>
          <View style={styles.mainCopy}>
            <AppText variant="label" color={theme.onHeroMuted}>
              {category.label}
            </AppText>
            <AppText
              variant="displaySmall"
              color={theme.onHero}
              numberOfLines={2}
              style={styles.name}>
              {document.name}
            </AppText>
            <View style={styles.expiryRow}>
              <Icon name="calendar-outline" size={14} color={theme.onHeroMuted} />
              <AppText
                variant="bodySmall"
                color={theme.onHeroMuted}
                numberOfLines={2}
                style={styles.expiryText}>
                Expires {formatDate(document.expiryDate, 'long')}
              </AppText>
            </View>
          </View>

          <ExpiryRing
            daysLeft={status.daysLeft}
            status={status.key}
            size={106}
            strokeWidth={7}
            onDark
          />
        </View>

        <View style={[styles.footer, { borderTopColor: 'rgba(247,244,232,0.14)' }]}>
          <View style={styles.footerCopy}>
            <Icon name="alert-circle-outline" size={16} color={theme.onHeroMuted} />
            <AppText variant="caption" color={theme.onHeroMuted} numberOfLines={1} style={styles.footerText}>
              {footerText}
            </AppText>
          </View>
          <View style={[styles.arrowButton, { backgroundColor: theme.onHero }]}>
            <Icon name="arrow-forward" size={17} color={theme.hero} />
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    padding: 19,
    overflow: 'hidden',
    gap: 18,
    minHeight: 220,
  },
  halo: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    borderWidth: 1,
    borderColor: 'rgba(247,244,232,0.10)',
    right: -92,
    top: -80,
  },
  haloSmall: {
    position: 'absolute',
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1,
    borderColor: 'rgba(247,244,232,0.08)',
    right: -36,
    top: -24,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mainCopy: {
    flex: 1,
    gap: 4,
  },
  name: {
    marginBottom: 2,
  },
  expiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  expiryText: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopWidth: 1,
    paddingTop: 13,
  },
  footerCopy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  footerText: {
    flex: 1,
  },
  arrowButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    backgroundColor: 'transparent',
    justifyContent: 'center',
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(247,244,232,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
