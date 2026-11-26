import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type LogoMarkProps = {
  size?: number;
  inverse?: boolean;
};

export function LogoMark({ size = 38, inverse = false }: LogoMarkProps) {
  const theme = useTheme();
  const backgroundColor = inverse ? theme.onHero : theme.hero;
  const color = inverse ? theme.hero : theme.onHero;

  return (
    <View
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor,
        },
      ]}>
      <AppText
        color={color}
        style={[
          styles.letter,
          {
            fontSize: size * 0.56,
            lineHeight: size * 0.66,
          },
        ]}>
        D
      </AppText>
      <View
        style={[
          styles.seal,
          {
            width: size * 0.2,
            height: size * 0.2,
            borderRadius: size,
            backgroundColor: theme.accent,
            top: size * 0.16,
            right: size * 0.16,
          },
        ]}
      />
    </View>
  );
}

type BrandLockupProps = {
  inverse?: boolean;
  compact?: boolean;
};

export function BrandLockup({ inverse = false, compact = false }: BrandLockupProps) {
  const theme = useTheme();

  return (
    <View style={styles.lockup}>
      <LogoMark size={compact ? 32 : 40} inverse={inverse} />
      <View>
        <AppText
          variant={compact ? 'subheading' : 'title'}
          color={inverse ? theme.onHero : theme.text}
          style={styles.wordmark}>
          DocuSafe
        </AppText>
        {!compact ? (
          <AppText variant="label" color={inverse ? theme.onHeroMuted : theme.textMuted}>
            Personal records
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontFamily: Fonts.display,
    marginTop: -1,
  },
  seal: {
    position: 'absolute',
  },
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  wordmark: {
    letterSpacing: -0.5,
  },
});
