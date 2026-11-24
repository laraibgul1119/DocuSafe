import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { IconButton } from '@/components/ui/icon-button';
import { Spacing } from '@/constants/theme';

type ScreenHeaderProps = {
  title: string;
  eyebrow?: string;
  onBack?: () => void;
  onClose?: boolean;
  right?: ReactNode;
};

export function ScreenHeader({ title, eyebrow, onBack, onClose = false, right }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      {onBack ? (
        <IconButton
          icon={onClose ? 'close' : 'chevron-back'}
          accessibilityLabel={onClose ? 'Close' : 'Go back'}
          onPress={onBack}
        />
      ) : (
        <View style={styles.placeholder} />
      )}

      <View style={styles.titleWrap}>
        {eyebrow ? (
          <AppText variant="label" tone="textMuted" numberOfLines={1}>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant="heading" numberOfLines={1}>
          {title}
        </AppText>
      </View>

      {right ?? <View style={styles.placeholder} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingVertical: Spacing.two,
    gap: 12,
  },
  titleWrap: {
    flex: 1,
    alignItems: 'center',
  },
  placeholder: {
    width: 42,
    height: 42,
  },
});
