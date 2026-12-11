import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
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
  const { colors, radius } = useTheme();
  const [current, setCurrent] = useState<{
    message: string;
    kind: ToastKind;
  } | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => setCurrent(null));
  }, [opacity]);

  const showToast = useCallback(
    ({ message, kind = 'info', durationMs = 2600 }: ToastPayload) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      setCurrent({ message, kind });
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
      timerRef.current = setTimeout(hide, durationMs);
    },
    [hide, opacity],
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
      ? colors.success
      : current?.kind === 'warning'
      ? colors.warning
      : current?.kind === 'error'
      ? colors.danger
      : colors.text;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {current ? (
        <View pointerEvents="none" style={styles.host}>
          <Animated.View
            style={[
              styles.banner,
              {
                opacity,
                backgroundColor: bgColor,
                borderRadius: radius.pill,
              },
            ]}
          >
            <Text style={[styles.text, { color: colors.surface }]}>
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
    paddingHorizontal: 18,
    paddingVertical: 11,
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 6,
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
});
