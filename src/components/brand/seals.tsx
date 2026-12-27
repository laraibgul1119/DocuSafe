import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { IconName } from '@/lib/icons';

type DecorativeSealProps = {
  size?: number;
  color?: string;
  opacity?: number;
  style?: StyleProp<ViewStyle>;
};

function SealRings({
  size,
  color,
  opacity = 1,
  tickCount = 48,
}: {
  size: number;
  color: string;
  opacity?: number;
  tickCount?: number;
}) {
  const ticks = Array.from({ length: tickCount }, (_, index) => {
    const angle = (index / tickCount) * Math.PI * 2;
    const inner = 40;
    const outer = index % 4 === 0 ? 35.5 : 37.5;
    return {
      x1: 50 + Math.cos(angle) * inner,
      y1: 50 + Math.sin(angle) * inner,
      x2: 50 + Math.cos(angle) * outer,
      y2: 50 + Math.sin(angle) * outer,
    };
  });

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={opacity}>
      <Circle cx="50" cy="50" r="46.5" stroke={color} strokeWidth="1.4" fill="none" />
      <Circle cx="50" cy="50" r="42.5" stroke={color} strokeWidth="0.8" fill="none" />
      <Circle cx="50" cy="50" r="31" stroke={color} strokeWidth="0.8" fill="none" />
      {ticks.map((tick, index) => (
        <Line
          key={index}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          stroke={color}
          strokeWidth={index % 4 === 0 ? 1.3 : 0.7}
          strokeLinecap="round"
        />
      ))}
    </Svg>
  );
}

export function DecorativeSeal({
  size = 220,
  color,
  opacity = 0.14,
  style,
}: DecorativeSealProps) {
  const theme = useTheme();

  return (
    <View style={[styles.stamp, { width: size, height: size }, style]} pointerEvents="none">
      <SealRings size={size} color={color ?? theme.onHero} opacity={opacity} />
    </View>
  );
}

type SealBadgeProps = {
  icon?: IconName;
  size?: number;
  color?: string;
  backgroundColor?: string;
  style?: StyleProp<ViewStyle>;
};

export function SealBadge({
  icon = 'checkmark',
  size = 132,
  color,
  backgroundColor,
  style,
}: SealBadgeProps) {
  const theme = useTheme();
  const foreground = color ?? theme.green;
  const fill = backgroundColor ?? theme.greenSoft;

  return (
    <View
      style={[
        styles.stamp,
        styles.badge,
        {
          width: size,
          height: size,
        },
        style,
      ]}>
      {/* Rings are absolutely filled so the centre circle overlays them instead of
          stacking below them (React Native defaults to a column layout).
          No rotation is applied: the stamp sits upright so the ticks and the
          checkmark render perfectly straight. */}
      <View style={styles.ringsLayer} pointerEvents="none">
        <SealRings size={size} color={foreground} opacity={0.55} />
      </View>
      <View
        style={[
          styles.badgeCenter,
          {
            width: size * 0.46,
            height: size * 0.46,
            borderRadius: size,
            backgroundColor: fill,
          },
        ]}>
        <Icon name={icon} size={size * 0.25} color={foreground} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stamp: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringsLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
  },
});
