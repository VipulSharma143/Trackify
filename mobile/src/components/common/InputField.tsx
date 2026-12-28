import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type ReturnKeyTypeOptions,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { AppIcon, type AppIconName } from './AppIcon';

type InputFieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string | null;
  helperText?: string;
  multiline?: boolean;
  numberOfLines?: number;
  keyboardType?: KeyboardTypeOptions;
  leftIcon?: AppIconName;
  rightSlot?: React.ReactNode;
  maxLength?: number;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  secureTextEntry?: boolean;
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?: () => void;
  style?: ViewStyle;
  testID?: string;
};

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  helperText,
  multiline = false,
  numberOfLines = 1,
  keyboardType = 'default',
  leftIcon,
  rightSlot,
  maxLength,
  autoCapitalize = 'sentences',
  secureTextEntry = false,
  returnKeyType,
  onSubmitEditing,
  style,
  testID,
}: InputFieldProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View style={[{ marginBottom: spacing.md }, style]}>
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
          styles.inputWrap,
          {
            backgroundColor: colors.inputBackground,
            borderColor: error ? colors.danger : colors.inputBorder,
            borderRadius: radius.md,
            paddingHorizontal: spacing.sm + 4,
            minHeight: multiline ? 88 : 48,
            alignItems: multiline ? 'flex-start' : 'center',
            paddingVertical: multiline ? spacing.sm : 0,
          },
        ]}
      >
        {leftIcon ? (
          <View
            style={{
              marginRight: spacing.sm,
              marginTop: multiline ? 2 : 0,
            }}
          >
            <AppIcon name={leftIcon} size={17} color={colors.iconColor} />
          </View>
        ) : null}
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          maxLength={maxLength}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          style={[
            typography.body,
            styles.input,
            {
              color: colors.text,
              textAlignVertical: multiline ? 'top' : 'center',
            },
          ]}
        />
        {rightSlot ? (
          <View style={{ marginLeft: spacing.sm }}>{rightSlot}</View>
        ) : null}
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
      ) : helperText ? (
        <Text
          style={[
            typography.caption,
            { color: colors.textMuted, marginTop: spacing.xs },
          ]}
        >
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inputWrap: {
    flexDirection: 'row',
    borderWidth: 1,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
  },
});
