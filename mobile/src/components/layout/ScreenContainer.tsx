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
import { maxContentWidth } from '../../theme/spacing';
import { useTheme } from '../../theme/ThemeContext';
import type {
  BackgroundSpec,
  CustomizableScreenId,
} from '../../theme/themeTypes';
import { BackgroundSurface } from '../common/BackgroundSurface';
import { MotionEntrance } from '../common/Motion';

type ScreenContainerProps = PropsWithChildren<{
  scrollable?: boolean;
  edges?: ReadonlyArray<Edge>;
  contentStyle?: ViewStyle;
  bottomPadding?: number;
  screenId?: CustomizableScreenId;
  backgroundOverride?: BackgroundSpec;
}>;

export function ScreenContainer({
  children,
  scrollable = true,
  edges = ['top', 'left', 'right'],
  contentStyle,
  bottomPadding = 24,
  screenId,
  backgroundOverride,
}: ScreenContainerProps): React.JSX.Element {
  const { spacing, motion, getScreenBackground } = useTheme();
  const bgSpec = backgroundOverride ?? getScreenBackground(screenId);

  const inner = (
    <MotionEntrance
      distance={motion.enabled ? motion.entranceDistance : 0}
      duration={motion.transitionMs}
      style={[
        styles.content,
        { maxWidth: maxContentWidth },
        ...(contentStyle ? [contentStyle] : []),
      ]}
    >
      {children}
    </MotionEntrance>
  );

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: bgSpec.solidColor }]}
      edges={edges}
    >
      <BackgroundSurface spec={bgSpec} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {scrollable ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            removeClippedSubviews={Platform.OS === 'android'}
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
  safe: { flex: 1, position: 'relative' },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  nonScroll: { flex: 1, alignItems: 'center' },
  content: { width: '100%' },
});
