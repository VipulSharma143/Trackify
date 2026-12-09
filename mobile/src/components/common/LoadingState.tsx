import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

type LoadingStateProps = {
  message?: string;
};

export function LoadingState({
  message = 'Loading your local ledger…',
}: LoadingStateProps): React.JSX.Element {
  const { colors, spacing, typography } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text
        style={[
          typography.body,
          { color: colors.textMuted, marginTop: spacing.md },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
