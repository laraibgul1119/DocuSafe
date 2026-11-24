import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextVariant =
  | 'display'
  | 'displaySmall'
  | 'title'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'bodyMedium'
  | 'bodySmall'
  | 'caption'
  | 'captionStrong'
  | 'label'
  | 'mono'
  | 'button';

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  tone?: ThemeColor;
  color?: string;
};

export function AppText({
  variant = 'body',
  tone = 'text',
  color,
  style,
  ...rest
}: AppTextProps) {
  const theme = useTheme();

  return (
    <Text
      {...rest}
      style={[styles.base, styles[variant], { color: color ?? theme[tone] }, style]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: Fonts.body,
  },
  display: {
    fontFamily: Fonts.display,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.2,
  },
  displaySmall: {
    fontFamily: Fonts.display,
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.7,
  },
  title: {
    fontFamily: Fonts.display,
    fontSize: 25,
    lineHeight: 31,
    letterSpacing: -0.4,
  },
  heading: {
    fontFamily: Fonts.bodyBold,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.3,
  },
  subheading: {
    fontFamily: Fonts.bodySemibold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  body: {
    fontFamily: Fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 22,
  },
  bodySmall: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  caption: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  captionStrong: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  mono: {
    fontFamily: Fonts.mono,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.5,
  },
  button: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
});
