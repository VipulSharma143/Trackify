import type { PropsWithChildren } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { maxContentWidth } from '../../theme/spacing';

type ScreenContainerProps = PropsWithChildren<{
  scrollable?: boolean;
  edges?: ReadonlyArray<Edge>;
  contentStyle?: ViewStyle;
  bottomPadding?: number;
}>;

export function ScreenContainer({
  children,
  scrollable = true,
  edges = ['top', 'left', 'right'],
  contentStyle,
  bottomPadding = 24,
}: ScreenContainerProps): React.JSX.Element {
  const { colors, spacing } = useTheme();

  const inner = (
    <View style={[styles.content, { maxWidth: maxContentWidth }, contentStyle]}>
      {children}
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={edges}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scrollable ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scroll,
              {
                paddingHorizontal: spacing.md,
                paddingTop: spacing.md,
                paddingBottom: bottomPadding,
              },
            ]}
          >
            {inner}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.nonScroll,
              {
                paddingHorizontal: spacing.md,
                paddingTop: spacing.md,
                paddingBottom: bottomPadding,
              },
            ]}
          >
            {inner}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  nonScroll: { flex: 1, alignItems: 'center' },
  content: { width: '100%' },
});
