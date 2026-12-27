import { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  WEEKDAYS_SHORT,
  formatDate,
  formatMonthYear,
  monthMatrix,
  parseISODate,
  sameDay,
  startOfToday,
  toISODate,
} from '@/lib/dates';

type DatePickerSheetProps = {
  visible: boolean;
  value?: string;
  title?: string;
  allowClear?: boolean;
  onClose: () => void;
  onSelect: (value: string | undefined) => void;
};

export function DatePickerSheet({
  visible,
  value,
  title = 'Choose a date',
  allowClear = false,
  onClose,
  onSelect,
}: DatePickerSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const initial = value ? parseISODate(value) : startOfToday();
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const today = startOfToday();
  const selected = value ? parseISODate(value) : null;
  const cells = monthMatrix(viewYear, viewMonth);

  const shiftMonth = (amount: number) => {
    const next = new Date(viewYear, viewMonth + amount, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const shiftYear = (amount: number) => {
    setViewYear((current) => current + amount);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <Pressable style={[styles.overlay, { backgroundColor: theme.overlay }]} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              paddingBottom: insets.bottom + 20,
              borderColor: theme.border,
            },
          ]}
          onPress={() => undefined}>
          <View style={styles.handleRow}>
            <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />
          </View>

          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <AppText variant="label" tone="textMuted">
                {title}
              </AppText>
              <AppText variant="title">{formatMonthYear(viewYear, viewMonth)}</AppText>
            </View>
            <IconButton icon="close" accessibilityLabel="Close calendar" onPress={onClose} size={38} />
          </View>

          <View style={styles.navRow}>
            <View style={styles.navGroup}>
              <IconButton icon="play-skip-back" accessibilityLabel="Previous year" onPress={() => shiftYear(-1)} size={36} />
              <IconButton icon="chevron-back" accessibilityLabel="Previous month" onPress={() => shiftMonth(-1)} size={36} />
            </View>
            <View style={styles.navGroup}>
              <IconButton icon="chevron-forward" accessibilityLabel="Next month" onPress={() => shiftMonth(1)} size={36} />
              <IconButton icon="play-skip-forward" accessibilityLabel="Next year" onPress={() => shiftYear(1)} size={36} />
            </View>
          </View>

          <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetScrollContent}>
            <View style={styles.weekRow}>
              {WEEKDAYS_SHORT.map((day, index) => (
                <View key={`${day}-${index}`} style={styles.cell}>
                  <AppText variant="captionStrong" tone="textMuted">
                    {day}
                  </AppText>
                </View>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map((cell, index) => {
                if (!cell) {
                  return <View key={`blank-${index}`} style={styles.cell} />;
                }

                const isSelected = selected ? sameDay(cell, selected) : false;
                const isToday = sameDay(cell, today);

                return (
                  <Pressable
                    key={toISODate(cell)}
                    accessibilityRole="button"
                    accessibilityLabel={formatDate(toISODate(cell), 'long')}
                    onPress={() => {
                      onSelect(toISODate(cell));
                      onClose();
                    }}
                    style={styles.cell}>
                    <View
                      style={[
                        styles.day,
                        isToday && !isSelected && { borderColor: theme.borderStrong, borderWidth: 1 },
                        isSelected && { backgroundColor: theme.hero },
                      ]}>
                      <AppText
                        variant="bodyMedium"
                        color={isSelected ? theme.onHero : theme.text}
                        style={isSelected && styles.selectedText}>
                        {cell.getDate()}
                      </AppText>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.footer}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Jump to today"
                onPress={() => {
                  onSelect(toISODate(startOfToday()));
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.quickAction,
                  { backgroundColor: theme.neutralSoft },
                  pressed && styles.pressed,
                ]}>
                <Icon name="today-outline" size={16} color={theme.text} />
                <AppText variant="captionStrong">Today</AppText>
              </Pressable>

              {allowClear ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear the selected date"
                  onPress={() => {
                    onSelect(undefined);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.quickAction,
                    { backgroundColor: theme.accentSoft },
                    pressed && styles.pressed,
                  ]}>
                  <Icon name="close-circle-outline" size={16} color={theme.accent} />
                  <AppText variant="captionStrong" color={theme.accent}>
                    Clear date
                  </AppText>
                </Pressable>
              ) : null}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

type DateFieldProps = {
  label: string;
  value?: string;
  placeholder?: string;
  optional?: boolean;
  error?: string;
  helper?: string;
  allowClear?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  onChange: (value: string | undefined) => void;
};

export function DateField({
  label,
  value,
  placeholder = 'Select a date',
  optional = false,
  error,
  helper,
  allowClear = false,
  containerStyle,
  onChange,
}: DateFieldProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <View style={containerStyle}>
      <View style={styles.fieldLabelRow}>
        <AppText variant="label" tone="textSecondary">
          {label}
        </AppText>
        {optional ? (
          <AppText variant="caption" tone="textMuted">
            Optional
          </AppText>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatDate(value, 'long') : placeholder}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [
          styles.field,
          {
            backgroundColor: theme.input,
            borderColor: error ? theme.red : theme.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}>
        <Icon name="calendar-outline" size={18} color={theme.textMuted} />
        <AppText
          variant="bodyMedium"
          color={value ? theme.text : theme.textMuted}
          numberOfLines={1}
          style={styles.fieldText}>
          {value ? formatDate(value, 'long') : placeholder}
        </AppText>
        <Icon name="chevron-down" size={16} color={theme.textMuted} />
      </Pressable>

      {error ? (
        <AppText variant="bodySmall" color={theme.red} style={styles.helper}>
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="bodySmall" tone="textMuted" style={styles.helper}>
          {helper}
        </AppText>
      ) : null}

      {open ? (
        <DatePickerSheet
          visible
          value={value}
          title={label}
          allowClear={allowClear}
          onClose={() => setOpen(false)}
          onSelect={onChange}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 8,
    maxHeight: '90%',
  },
  sheetScroll: {
    flexShrink: 1,
  },
  sheetScrollContent: {
    paddingBottom: 4,
  },
  handleRow: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: {
    gap: 2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  navGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  weekRow: {
    flexDirection: 'row',
    marginTop: 12,
    marginBottom: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.2857%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedText: {
    fontFamily: Fonts.bodyBold,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  quickAction: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  pressed: {
    opacity: 0.65,
  },
  fieldLabelRow: {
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
  fieldText: {
    flex: 1,
  },
  helper: {
    marginTop: 6,
    marginLeft: 2,
  },
});
