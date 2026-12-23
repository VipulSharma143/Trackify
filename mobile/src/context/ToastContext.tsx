import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppIcon, type AppIconName } from '../components/common/AppIcon';
import { getReadableForeground, withAlpha } from '../theme/colors';
import { useTheme } from '../theme/ThemeContext';

export type ToastKind = 'success' | 'info' | 'warning' | 'error';

type ToastPayload = {
  message: string;
  kind?: ToastKind;
  durationMs?: number;
};

type ToastContextValue = {
  showToast: (payload: ToastPayload) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const { colors, radius, elevation, motion } = useTheme();
  const [current, setCurrent] = useState<{
    message: string;
    kind: ToastKind;
  } | null>(null);
  const anim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const useNative = Platform.OS !== 'web';

  const hide = useCallback(() => {
    if (!motion.enabled) {
      anim.setValue(0);
      setCurrent(null);
      return;
    }
    Animated.timing(anim, {
      toValue: 0,
      duration: 160,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: useNative,
    }).start(() => setCurrent(null));
  }, [anim, motion.enabled, useNative]);

  const showToast = useCallback(
    ({ message, kind = 'info', durationMs = 2600 }: ToastPayload) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setCurrent({ message, kind });
      if (!motion.enabled) {
        anim.setValue(1);
      } else {
        anim.setValue(0);
        Animated.spring(anim, {
          toValue: 1,
          friction: motion.springFriction,
          tension: motion.springTension,
          useNativeDriver: useNative,
        }).start();
      }
      timerRef.current = setTimeout(hide, durationMs);
    },
    [
      anim,
      hide,
      motion.enabled,
      motion.springFriction,
      motion.springTension,
      useNative,
    ],
  );

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  const bgColor =
    current?.kind === 'success'
      ? colors.primary
      : current?.kind === 'warning'
      ? colors.warning
      : current?.kind === 'error'
      ? colors.danger
      : colors.surfaceElevated;

  const fgColor =
    current?.kind === 'info' ? colors.text : getReadableForeground(bgColor);

  const borderColor =
    current?.kind === 'info'
      ? withAlpha(colors.primary, 0.55)
      : withAlpha(fgColor, 0.2);

  const iconName: AppIconName =
    current?.kind === 'success'
      ? 'check'
      : current?.kind === 'warning' || current?.kind === 'error'
      ? 'warning'
      : 'info';

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });
  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1],
  });

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {current ? (
        <View pointerEvents="none" style={styles.host}>
          <Animated.View
            style={[
              styles.banner,
              elevation('lg'),
              {
                opacity: anim,
                backgroundColor: bgColor,
                borderColor,
                borderRadius: radius.pill,
                transform: [{ translateY }, { scale }],
              },
            ]}
          >
            <AppIcon
              name={iconName}
              size={15}
              color={current.kind === 'info' ? colors.primary : fgColor}
            />
            <Text style={[styles.text, { color: fgColor }]}>
              {current.message}
            </Text>
          </Animated.View>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside ToastProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 92,
    alignItems: 'center',
    zIndex: 999,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 11,
    maxWidth: 420,
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
});
