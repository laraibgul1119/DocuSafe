import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { getCategory, type DocumentCategory } from '@/data/categories';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { withAlpha } from '@/lib/color';

type DocumentThumbProps = {
  category: DocumentCategory;
  width?: number;
  height?: number;
};

export function DocumentThumb({ category, width = 54, height = 64 }: DocumentThumbProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const meta = getCategory(category);

  return (
    <LinearGradient
      colors={[theme.surfaceElevated, withAlpha(meta.tint, scheme === 'dark' ? 0.3 : 0.16)]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.thumb, { width, height, borderColor: theme.border }]}>
      <View style={[styles.rule, { backgroundColor: withAlpha(meta.tint, 0.45) }]} />
      <Icon name={meta.icon} size={22} color={meta.tint} />
      <AppText variant="mono" color={meta.tint} style={styles.code}>
        {meta.code}
      </AppText>
      <View style={[styles.corner, { backgroundColor: theme.surface, borderColor: theme.border }]} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  thumb: {
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rule: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    height: 1,
    opacity: 0.6,
  },
  code: {
    position: 'absolute',
    bottom: 7,
    fontSize: 8,
    letterSpacing: 1.2,
  },
  corner: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 11,
    height: 11,
    borderBottomLeftRadius: 6,
    borderLeftWidth: 1,
    borderBottomWidth: 1,
  },
});
