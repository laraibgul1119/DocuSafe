import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { IconName } from '@/lib/icons';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        { borderColor: theme.borderStrong, backgroundColor: theme.surface },
      ]}>
      <View style={[styles.icon, { backgroundColor: theme.neutralSoft }]}>
        <Icon name={icon} size={24} color={theme.textSecondary} />
      </View>
      <View style={styles.copy}>
        <AppText variant="subheading" style={styles.center}>
          {title}
        </AppText>
        <AppText variant="bodySmall" tone="textSecondary" style={styles.center}>
          {description}
        </AppText>
      </View>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: theme.hero },
            pressed && styles.pressed,
          ]}>
          <AppText variant="captionStrong" color={theme.onHero}>
            {actionLabel}
          </AppText>
          <Icon name="arrow-forward" size={14} color={theme.onHero} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: Radius.lg,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 14,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    gap: 4,
  },
  center: {
    textAlign: 'center',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
    minHeight: 44,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.7,
  },
});
