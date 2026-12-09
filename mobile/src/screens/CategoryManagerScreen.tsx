import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon, type AppIconName } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { InputField } from '../components/common/InputField';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useTheme } from '../theme/ThemeContext';
import type { TransactionType } from '../types/finance.types';
import type { RootStackParamList } from '../types/navigation.types';

type Props = NativeStackScreenProps<RootStackParamList, 'CategoryManager'>;

const ICON_CHOICES: ReadonlyArray<AppIconName> = [
  'food',
  'transport',
  'shopping',
  'home',
  'bills',
  'health',
  'entertainment',
  'travel',
  'education',
  'salary',
  'freelance',
  'investment',
  'gift',
  'tag',
];

const COLOR_CHOICES = [
  '#059669',
  '#2563EB',
  '#7C3AED',
  '#D97706',
  '#E11D48',
  '#0D9488',
  '#EA580C',
  '#6366F1',
];

export function CategoryManagerScreen({
  navigation,
}: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { categories, addCategory, deleteCategory } = useFinance();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [icon, setIcon] = useState<AppIconName>('tag');
  const [color, setColor] = useState(COLOR_CHOICES[0]);
  const [nameError, setNameError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const expenseCategories = categories.filter(c => c.type === 'expense');
  const incomeCategories = categories.filter(c => c.type === 'income');

  const handleCreate = async (): Promise<void> => {
    if (!name.trim()) {
      setNameError('Enter a category name.');
      return;
    }
    await addCategory({ name, type, icon, color });
    setName('');
    setNameError(null);
    setSheetOpen(false);
  };

  const renderGroup = (title: string, items: typeof categories) => (
    <AppCard title={title}>
      {items.map(cat => (
        <View
          key={cat.id}
          style={[styles.catRow, { borderBottomColor: colors.border }]}
        >
          <View style={styles.catLeft}>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: `${cat.color}20`, borderRadius: radius.md },
              ]}
            >
              <AppIcon name={cat.icon} size={18} color={cat.color} />
            </View>
            <View>
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                {cat.name}
              </Text>
              <Text style={[typography.micro, { color: colors.textMuted }]}>
                {cat.isSystem ? 'Default category' : 'Custom category'}
              </Text>
            </View>
          </View>
          {!cat.isSystem ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Delete ${cat.name}`}
              onPress={() => setDeleteId(cat.id)}
              hitSlop={8}
            >
              <AppIcon name="trash" size={18} color={colors.danger} />
            </Pressable>
          ) : null}
        </View>
      ))}
    </AppCard>
  );

  return (
    <ScreenContainer>
      <AppHeader
        title="Categories"
        subtitle="Organise expenses and income"
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton
            title="New"
            icon="plus"
            size="sm"
            onPress={() => setSheetOpen(true)}
          />
        }
      />

      {renderGroup('Expense Categories', expenseCategories)}
      {renderGroup('Income Categories', incomeCategories)}

      <BottomSheet
        visible={sheetOpen}
        title="Create Custom Category"
        onClose={() => setSheetOpen(false)}
      >
        <View style={[styles.typeRow, { marginBottom: spacing.md }]}>
          {(['expense', 'income'] as const).map(item => {
            const active = type === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                onPress={() => setType(item)}
                style={[
                  styles.typeChip,
                  {
                    borderRadius: radius.md,
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                >
                  {item === 'expense' ? 'Expense' : 'Income'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <InputField
          label="Category Name"
          value={name}
          onChangeText={t => {
            setName(t);
            setNameError(null);
          }}
          placeholder="e.g. Subscriptions, Pet Care"
          error={nameError}
        />

        <Text
          style={[
            typography.label,
            { color: colors.textSecondary, marginBottom: spacing.sm },
          ]}
        >
          Icon
        </Text>
        <View style={[styles.pickerGrid, { marginBottom: spacing.md }]}>
          {ICON_CHOICES.map(ic => {
            const active = ic === icon;
            return (
              <Pressable
                key={ic}
                accessibilityRole="button"
                onPress={() => setIcon(ic)}
                style={[
                  styles.iconChoice,
                  {
                    borderRadius: radius.md,
                    borderColor: active ? color : colors.border,
                    backgroundColor: active
                      ? `${color}22`
                      : colors.surfaceMuted,
                  },
                ]}
              >
                <AppIcon
                  name={ic}
                  size={18}
                  color={active ? color : colors.textSecondary}
                />
              </Pressable>
            );
          })}
        </View>

        <Text
          style={[
            typography.label,
            { color: colors.textSecondary, marginBottom: spacing.sm },
          ]}
        >
          Colour
        </Text>
        <View style={[styles.pickerGrid, { marginBottom: spacing.lg }]}>
          {COLOR_CHOICES.map(hex => {
            const active = hex === color;
            return (
              <Pressable
                key={hex}
                accessibilityRole="button"
                onPress={() => setColor(hex)}
                style={[
                  styles.colorDot,
                  {
                    backgroundColor: hex,
                    borderWidth: active ? 3 : 0,
                    borderColor: colors.text,
                  },
                ]}
              />
            );
          })}
        </View>

        <AppButton
          title="Create Category"
          onPress={() => {
            handleCreate().catch(() => undefined);
          }}
          fullWidth
        />
      </BottomSheet>

      <ConfirmationDialog
        visible={deleteId !== null}
        title="Delete Custom Category?"
        message="Existing transactions using this category will still remain in your ledger."
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          const target = deleteId;
          setDeleteId(null);
          if (target) {
            deleteCategory(target).catch(() => undefined);
          }
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  typeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 1.5,
  },
  pickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconChoice: {
    width: 42,
    height: 42,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
});
