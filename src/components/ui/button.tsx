import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Radius, type Theme } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pressHaptic } from '@/lib/haptics';
import type { IconName } from '@/lib/icons';

type ButtonVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

type VariantStyle = {
  backgroundColor: string;
  borderColor: string;
  color: string;
};

function variantStyle(variant: ButtonVariant, theme: Theme): VariantStyle {
  switch (variant) {
    case 'accent':
      return { backgroundColor: theme.accent, borderColor: theme.accent, color: theme.onAccent };
    case 'outline':
      return { backgroundColor: 'transparent', borderColor: theme.borderStrong, color: theme.text };
    case 'ghost':
      return { backgroundColor: 'transparent', borderColor: 'transparent', color: theme.textSecondary };
    case 'danger':
      return { backgroundColor: theme.redSoft, borderColor: theme.redSoft, color: theme.red };
    case 'primary':
    default:
      return { backgroundColor: theme.hero, borderColor: theme.hero, color: theme.onHero };
  }
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconPosition = 'right',
  disabled = false,
  compact = false,
  style,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const colors = variantStyle(variant, theme);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        pressHaptic();
        onPress?.();
      }}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.backgroundColor,
          borderColor: colors.borderColor,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          transform: [{ scale: pressed && !disabled ? 0.985 : 1 }],
        },
        compact && styles.compact,
        style,
      ]}>
      <View style={styles.labelRow}>
        {icon && iconPosition === 'left' ? (
          <Icon name={icon} size={18} color={colors.color} />
        ) : null}
        <AppText variant="button" color={colors.color} numberOfLines={1} style={styles.labelText}>
          {label}
        </AppText>
        {icon && iconPosition === 'right' ? (
          <Icon name={icon} size={18} color={colors.color} />
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: {
    minHeight: 44,
    paddingHorizontal: 16,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  labelText: {
    flexShrink: 1,
  },
});
