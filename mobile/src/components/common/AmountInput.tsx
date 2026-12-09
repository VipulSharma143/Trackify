import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import type { CurrencyCode } from '../../types/finance.types';
import { getCurrencyInfo } from '../../utils/format';

type AmountInputProps = {
  label?: string;
  value: string;
  onChangeValue: (next: string) => void;
  currency: CurrencyCode;
  accentColor?: string;
  error?: string | null;
  testID?: string;
};

export function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) {
    return cleaned;
  }
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

export function AmountInput({
  label = 'AMOUNT',
  value,
  onChangeValue,
  currency,
  accentColor,
  error,
  testID,
}: AmountInputProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const info = getCurrencyInfo(currency);
  const effectiveAccent = accentColor ?? colors.primary;

  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text
        style={[
          typography.label,
          { color: colors.textMuted, marginBottom: spacing.xs + 2 },
        ]}
      >
        {label}
      </Text>
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : effectiveAccent,
            borderRadius: radius.lg,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm + 4,
          },
        ]}
      >
        <Text
          style={[
            typography.title,
            { color: effectiveAccent, marginRight: spacing.sm },
          ]}
        >
          {info.symbol}
        </Text>
        <TextInput
          testID={testID}
          value={value}
          onChangeText={text => onChangeValue(sanitizeDecimalInput(text))}
          placeholder="0.00"
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          style={[typography.amountHero, styles.input, { color: colors.text }]}
        />
        <View
          style={[
            styles.codePill,
            {
              backgroundColor: colors.surfaceMuted,
              borderRadius: radius.pill,
            },
          ]}
        >
          <Text style={[typography.micro, { color: colors.textSecondary }]}>
            {info.code}
          </Text>
        </View>
      </View>
      {error ? (
        <Text
          style={[
            typography.caption,
            { color: colors.danger, marginTop: spacing.xs },
          ]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    paddingVertical: 4,
  },
  codePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
