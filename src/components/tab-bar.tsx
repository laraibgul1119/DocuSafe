import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { MaxContentWidth, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { pressHaptic } from '@/lib/haptics';
import type { IconName } from '@/lib/icons';

const TAB_META: Record<string, { label: string; icon: IconName; activeIcon: IconName }> = {
  index: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  alerts: { label: 'Reminders', icon: 'notifications-outline', activeIcon: 'notifications' },
  profile: { label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
};

export function AppTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.outer,
        {
          backgroundColor: theme.tabBar,
          borderTopColor: theme.border,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}>
      <View style={styles.inner}>
        {state.routes.map((route, index) => {
          const meta = TAB_META[route.name] ?? TAB_META.index;
          const focused = state.index === index;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!focused && !event.defaultPrevented) {
              pressHaptic();
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={meta.label}
              onPress={onPress}
              style={styles.tab}>
              <View
                style={[
                  styles.iconPill,
                  focused && { backgroundColor: theme.neutralSoft },
                ]}>
                <Icon
                  name={focused ? meta.activeIcon : meta.icon}
                  size={21}
                  color={focused ? theme.heroFg : theme.textMuted}
                />
              </View>
              <AppText
                variant="label"
                color={focused ? theme.heroFg : theme.textMuted}
                style={styles.label}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderTopWidth: 1,
    paddingTop: 8,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 18,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 3,
  },
  iconPill: {
    width: 52,
    height: 30,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 9,
    letterSpacing: 0.6,
  },
});
