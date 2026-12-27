import { StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Radius, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pressHaptic } from '@/lib/haptics';
import type { IconName } from '@/lib/icons';

type SwitchRowProps = {
  title: string;
  description?: string;
  icon: IconName;
  value: boolean;
  onValueChange: (value: boolean) => void;
  iconTone?: ThemeColor;
  showDivider?: boolean;
};

export function SwitchRow({
  title,
  description,
  icon,
  value,
  onValueChange,
  iconTone = 'heroFg',
  showDivider = false,
}: SwitchRowProps) {
  const theme = useTheme();

  return (
    <View style={[styles.row, showDivider && { borderTopWidth: 1, borderTopColor: theme.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: theme.neutralSoft }]}>
        <Icon name={icon} size={19} color={theme[iconTone]} />
      </View>

      <View style={styles.copy}>
        <AppText variant="subheading">{title}</AppText>
        {description ? (
          <AppText variant="bodySmall" tone="textSecondary">
            {description}
          </AppText>
        ) : null}
      </View>

      <Switch
        accessibilityLabel={title}
        value={value}
        onValueChange={(next) => {
          pressHaptic();
          onValueChange(next);
        }}
        trackColor={{ false: theme.surfaceAlt, true: theme.hero }}
        thumbColor={theme.accent}
        ios_backgroundColor={theme.surfaceAlt}
        // react-native-web only: keeps the ON thumb from falling back to RNW's
        // default teal (#009688); native ignores this prop entirely.
        {...({ activeThumbColor: theme.accent } as object)}
        style={styles.switch}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 15,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  switch: {
    height: 31,
    width: 51,
  },
});
