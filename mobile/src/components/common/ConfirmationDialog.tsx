import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppButton } from './AppButton';

type ConfirmationDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps): React.JSX.Element {
  const { colors, radius, spacing, typography, elevation } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable
        style={[styles.backdrop, { backgroundColor: colors.overlay }]}
        onPress={onCancel}
      >
        <Pressable
          onPress={() => undefined}
          style={[
            styles.dialog,
            elevation('lg'),
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radius.xl,
              padding: spacing.lg,
            },
          ]}
        >
          <Text
            style={[
              typography.heading,
              { color: colors.text, marginBottom: spacing.xs + 2 },
            ]}
          >
            {title}
          </Text>
          <Text
            style={[
              typography.body,
              { color: colors.textMuted, marginBottom: spacing.lg },
            ]}
          >
            {message}
          </Text>
          <View style={styles.actions}>
            <View style={styles.actionBtn}>
              <AppButton
                title={cancelLabel}
                variant="secondary"
                onPress={onCancel}
                fullWidth
              />
            </View>
            <View style={styles.actionBtn}>
              <AppButton
                title={confirmLabel}
                variant={destructive ? 'danger' : 'primary'}
                onPress={onConfirm}
                fullWidth
              />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
});
