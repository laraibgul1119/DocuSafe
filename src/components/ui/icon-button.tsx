import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { pressHaptic } from '@/lib/haptics';
import type { IconName } from '@/lib/icons';

type IconButtonProps = {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  variant?: 'surface' | 'ghost' | 'dark';
  size?: number;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'surface',
  size = 42,
  style,
}: IconButtonProps) {
  const theme = useTheme();

  const backgroundColor =
    variant === 'dark' ? theme.hero : variant === 'surface' ? theme.surface : 'transparent';
  const borderColor =
    variant === 'surface' ? theme.border : variant === 'dark' ? theme.hero : 'transparent';
  const iconColor = variant === 'dark' ? theme.onHero : theme.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={6}
      onPress={() => {
        pressHaptic();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
          borderColor,
          opacity: pressed ? 0.65 : 1,
        },
        style,
      ]}>
      <Icon name={icon} size={Math.round(size * 0.46)} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
