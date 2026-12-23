import { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { withAlpha } from '../../theme/colors';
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
  const { colors, radius, spacing, typography, elevation, motion } = useTheme();
  const scale = useRef(new Animated.Value(0.94)).current;
  const useNative = Platform.OS !== 'web';
  const accent = destructive ? colors.danger : colors.primary;

  useEffect(() => {
    if (!visible) return;
    if (!motion.enabled) {
      scale.setValue(1);
      return;
    }
    scale.setValue(0.94);
    Animated.spring(scale, {
      toValue: 1,
      friction: motion.springFriction,
      tension: motion.springTension,
      useNativeDriver: useNative,
    }).start();
  }, [
    motion.enabled,
    motion.springFriction,
    motion.springTension,
    scale,
    useNative,
    visible,
  ]);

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
        <Pressable onPress={() => undefined} style={styles.dialogWrap}>
          <Animated.View
            style={[
              styles.dialog,
              elevation('lg'),
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: withAlpha(accent, 0.45),
                borderTopColor: accent,
                borderTopWidth: 3,
                borderRadius: radius.xl,
                padding: spacing.lg,
                transform: [{ scale }],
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
          </Animated.View>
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
  dialogWrap: {
    width: '100%',
    maxWidth: 420,
  },
  dialog: {
    width: '100%',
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
