import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  destructive?: boolean;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  onCancel,
  onConfirm,
  destructive = false,
}: ConfirmDialogProps) {
  const theme = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
      accessibilityViewIsModal>
      <Pressable style={[styles.overlay, { backgroundColor: theme.overlay }]} onPress={onCancel}>
        <Pressable
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={() => undefined}>
          <View
            style={[
              styles.icon,
              { backgroundColor: destructive ? theme.redSoft : theme.accentSoft },
            ]}>
            <Icon
              name={destructive ? 'trash-outline' : 'help-circle-outline'}
              size={24}
              color={destructive ? theme.red : theme.accent}
            />
          </View>

          <View style={styles.copy}>
            <AppText variant="heading" style={styles.center}>
              {title}
            </AppText>
            <AppText variant="bodySmall" tone="textSecondary" style={styles.center}>
              {message}
            </AppText>
          </View>

          <View style={styles.actions}>
            <Button label="Cancel" variant="outline" compact style={styles.action} onPress={onCancel} />
            <Button
              label={confirmLabel}
              variant={destructive ? 'danger' : 'primary'}
              compact
              style={styles.action}
              onPress={onConfirm}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: 22,
    gap: 16,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  copy: {
    gap: 5,
  },
  center: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 9,
  },
  action: {
    flex: 1,
  },
});
