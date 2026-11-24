import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { HeroStatusColors, type Theme, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ExpiryStatusKey } from '@/lib/dates';

const STATUS_STYLES: Record<
  ExpiryStatusKey,
  { background: ThemeColor; foreground: ThemeColor; label: string }
> = {
  valid: { background: 'greenSoft', foreground: 'green', label: 'Valid' },
  soon: { background: 'amberSoft', foreground: 'amber', label: 'Expiring soon' },
  urgent: { background: 'redSoft', foreground: 'red', label: 'Renew now' },
  expired: { background: 'redSoft', foreground: 'red', label: 'Expired' },
};

type StatusPillProps = {
  status: ExpiryStatusKey;
  label?: string;
  onDark?: boolean;
  compact?: boolean;
};

export function statusColor(theme: Theme, status: ExpiryStatusKey): string {
  return theme[STATUS_STYLES[status].foreground];
}

export function StatusPill({ status, label, onDark = false, compact = false }: StatusPillProps) {
  const theme = useTheme();
  const style = STATUS_STYLES[status];

  const backgroundColor = onDark ? 'rgba(247,244,232,0.12)' : theme[style.background];
  const foreground = onDark ? HeroStatusColors[status] : theme[style.foreground];

  return (
    <View
      style={[
        styles.pill,
        compact && styles.compact,
        { backgroundColor },
      ]}>
      <View style={[styles.dot, { backgroundColor: foreground }]} />
      <AppText
        variant="captionStrong"
        color={foreground}
        style={compact && styles.compactText}
        numberOfLines={1}>
        {label ?? style.label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  compact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  compactText: {
    fontSize: 10,
    lineHeight: 14,
  },
});
