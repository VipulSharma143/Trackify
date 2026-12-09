import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import type { Category } from '../../types/finance.types';
import { AppIcon } from '../common/AppIcon';

type CategorySelectorProps = {
  categories: ReadonlyArray<Category>;
  selectedCategoryId: string;
  onSelect: (categoryId: string) => void;
  onAddCategory?: () => void;
};

export function CategorySelector({
  categories,
  selectedCategoryId,
  onSelect,
  onAddCategory,
}: CategorySelectorProps): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();

  return (
    <View style={{ marginBottom: spacing.md }}>
      <View style={[styles.labelRow, { marginBottom: spacing.sm }]}>
        <Text style={[typography.label, { color: colors.textSecondary }]}>
          Category
        </Text>
        {onAddCategory ? (
          <Pressable accessibilityRole="button" onPress={onAddCategory}>
            <Text
              style={[
                typography.caption,
                { color: colors.primary, fontWeight: '600' },
              ]}
            >
              + Custom
            </Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.grid}>
        {categories.map(cat => {
          const selected = cat.id === selectedCategoryId;
          return (
            <Pressable
              key={cat.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(cat.id)}
              style={({ pressed }) => [
                styles.chip,
                {
                  borderRadius: radius.md,
                  borderColor: selected ? cat.color : colors.border,
                  backgroundColor: selected
                    ? `${cat.color}1E`
                    : colors.surfaceMuted,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.iconDot,
                  {
                    backgroundColor: selected ? cat.color : colors.surface,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <AppIcon
                  name={cat.icon}
                  size={15}
                  color={selected ? '#FFFFFF' : cat.color}
                />
              </View>
              <Text
                style={[
                  typography.caption,
                  {
                    color: selected ? colors.text : colors.textSecondary,
                    fontWeight: selected ? '700' : '500',
                  },
                ]}
                numberOfLines={1}
              >
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 7,
  },
  iconDot: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
