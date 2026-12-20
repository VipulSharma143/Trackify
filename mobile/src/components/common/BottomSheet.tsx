import { useEffect, useRef, type PropsWithChildren } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon } from './AppIcon';

type BottomSheetProps = PropsWithChildren<{
  visible: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
}>;

export function BottomSheet({
  visible,
  title,
  subtitle,
  onClose,
  children,
}: BottomSheetProps): React.JSX.Element {
  const { colors, isDark, radius, spacing, typography } = useTheme();
  const useNative = Platform.OS !== 'web';
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(56)).current;

  useEffect(() => {
    if (!visible) {
      backdropOpacity.setValue(0);
      sheetTranslateY.setValue(56);
      return;
    }
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useNative,
      }),
      Animated.spring(sheetTranslateY, {
        toValue: 0,
        friction: 11,
        tension: 200,
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [backdropOpacity, sheetTranslateY, useNative, visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View
        style={[
          styles.overlay,
          { backgroundColor: colors.overlay, opacity: backdropOpacity },
        ]}
      >
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              borderColor: colors.border,
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.18)'
                : 'rgba(255, 255, 255, 0.96)',
              paddingHorizontal: spacing.md,
              paddingTop: spacing.sm + 4,
              paddingBottom: spacing.lg,
              transform: [{ translateY: sheetTranslateY }],
            },
          ]}
        >
          <View
            style={[
              styles.handle,
              {
                backgroundColor: colors.borderStrong,
                marginBottom: spacing.sm,
              },
            ]}
          />
          <View style={[styles.header, { marginBottom: spacing.md }]}>
            <View style={styles.headerText}>
              <Text style={[typography.heading, { color: colors.text }]}>
                {title}
              </Text>
              {subtitle ? (
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textMuted, marginTop: 2 },
                  ]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close sheet"
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeBtn,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderRadius: radius.pill,
                  opacity: pressed ? 0.72 : 1,
                },
              ]}
            >
              <AppIcon name="close" size={18} color={colors.text} />
            </Pressable>
          </View>
          <ScrollView
            style={styles.bodyScroll}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    maxHeight: '85%',
    borderTopWidth: 1.5,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    flexGrow: 0,
  },
});
