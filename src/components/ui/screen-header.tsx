import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandLockup } from '@/components/brand/logo';
import { AppText } from '@/components/ui/app-text';
import { IconButton } from '@/components/ui/icon-button';
import { Spacing } from '@/constants/theme';

type ScreenHeaderProps = {
  title: string;
  eyebrow?: string;
  /** Shows the DocuSafe brand above the title, like every other screen. */
  brand?: boolean;
  onBack?: () => void;
  onClose?: boolean;
  right?: ReactNode;
};

export function ScreenHeader({
  title,
  eyebrow,
  brand = false,
  onBack,
  onClose = false,
  right,
}: ScreenHeaderProps) {
  return (
    <View>
      {brand ? (
        <View style={styles.brandRow}>
          <BrandLockup compact />
        </View>
      ) : null}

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
    </View>
  );
}

const styles = StyleSheet.create({
  brandRow: {
    paddingBottom: 6,
  },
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
