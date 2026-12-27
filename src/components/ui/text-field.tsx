import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { IconName } from '@/lib/icons';

type TextFieldProps = TextInputProps & {
  label?: string;
  icon?: IconName;
  error?: string;
  helper?: string;
  optional?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

export function TextField({
  label,
  icon,
  error,
  helper,
  optional = false,
  containerStyle,
  style,
  secureTextEntry,
  multiline,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isPassword = Boolean(secureTextEntry);

  return (
    <View style={containerStyle}>
      {(label || optional) && (
        <View style={styles.labelRow}>
          {label ? (
            <AppText variant="label" tone="textSecondary">
              {label}
            </AppText>
          ) : null}
          {optional ? (
            <AppText variant="caption" tone="textMuted">
              Optional
            </AppText>
          ) : null}
        </View>
      )}

      <View
        style={[
          styles.field,
          {
            backgroundColor: theme.input,
            borderColor: error ? theme.red : focused ? theme.heroFg : theme.border,
          },
          multiline && styles.multilineField,
          focused && styles.focused,
        ]}>
        {icon ? (
          <Icon name={icon} size={18} color={focused ? theme.heroFg : theme.textMuted} />
        ) : null}
        <TextInput
          accessibilityLabel={label}
          {...rest}
          multiline={multiline}
          secureTextEntry={isPassword && !revealed}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={theme.textMuted}
          selectionColor={theme.accent}
          style={[
            styles.input,
            { color: theme.text },
            multiline && styles.multilineInput,
            style,
          ]}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            hitSlop={10}
            onPress={() => setRevealed((current) => !current)}>
            <Icon
              name={revealed ? 'eye-off-outline' : 'eye-outline'}
              size={19}
              color={theme.textMuted}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <AppText variant="bodySmall" color={theme.red} style={styles.helper}>
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="bodySmall" tone="textMuted" style={styles.helper}>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 7,
  },
  field: {
    minHeight: 56,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  focused: {
    borderWidth: 2,
  },
  multilineField: {
    minHeight: 108,
    alignItems: 'flex-start',
    paddingTop: 15,
    paddingBottom: 15,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 21,
    paddingVertical: 0,
  },
  multilineInput: {
    minHeight: 78,
    textAlignVertical: 'top',
  },
  helper: {
    marginTop: 6,
    marginLeft: 2,
  },
});
