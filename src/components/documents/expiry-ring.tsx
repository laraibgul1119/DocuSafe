import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '@/components/ui/app-text';
import { Fonts, HeroStatusColors } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ExpiryStatusKey } from '@/lib/dates';

type ExpiryRingProps = {
  daysLeft: number;
  status: ExpiryStatusKey;
  size?: number;
  strokeWidth?: number;
  onDark?: boolean;
  labelColor?: string;
  numberColor?: string;
};

const MAX_DAYS = 365;

const STATUS_COLOR_KEY = {
  valid: 'green',
  soon: 'amber',
  urgent: 'red',
  expired: 'red',
} as const;

export function ExpiryRing({
  daysLeft,
  status,
  size = 104,
  strokeWidth = 7,
  onDark = false,
  labelColor,
  numberColor,
}: ExpiryRingProps) {
  const theme = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, daysLeft / MAX_DAYS));
  const dashOffset = circumference * (1 - progress);
  const color = onDark ? HeroStatusColors[status] : theme[STATUS_COLOR_KEY[status]];
  const value = Math.abs(daysLeft);
  const unit =
    daysLeft < 0
      ? 'days ago'
      : daysLeft === 0
        ? 'today'
        : daysLeft === 1
          ? 'day left'
          : 'days left';

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={onDark ? 'rgba(247,244,232,0.16)' : theme.surfaceAlt}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>

      <View style={styles.center}>
        <AppText
          color={numberColor ?? color}
          style={[styles.number, { fontSize: size * 0.29, lineHeight: size * 0.31 }]}>
          {value}
        </AppText>
        <AppText
          variant="caption"
          color={labelColor ?? (onDark ? theme.onHeroMuted : theme.textSecondary)}
          style={styles.unit}>
          {unit}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  svg: {
    position: 'absolute',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 2,
  },
  number: {
    fontFamily: Fonts.display,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    marginTop: -2,
    fontSize: 10,
    lineHeight: 13,
  },
});
