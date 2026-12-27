import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';

type SectionHeadingProps = {
  title: string;
  caption?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function SectionHeading({ title, caption, actionLabel, onAction }: SectionHeadingProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.left}>
        <AppText variant="heading">{title}</AppText>
        {caption ? (
          <AppText variant="caption" tone="textMuted">
            {caption}
          </AppText>
        ) : null}
      </View>

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          hitSlop={12}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
          <AppText variant="captionStrong" color={theme.heroFg}>
            {actionLabel}
          </AppText>
          <Icon name="chevron-forward" size={14} color={theme.heroFg} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  left: {
    flex: 1,
    gap: 3,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingBottom: 2,
  },
  pressed: {
    opacity: 0.6,
  },
});
