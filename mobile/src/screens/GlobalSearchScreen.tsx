import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon, type AppIconName } from '../components/common/AppIcon';
import { EmptyState } from '../components/common/EmptyState';
import { SearchBar } from '../components/common/SearchBar';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useFinance } from '../context/FinanceContext';
import { useGroups } from '../context/GroupContext';
import { useLife } from '../context/LifeContext';
import {
  type GlobalSearchEntity,
  runGlobalSearch,
} from '../services/lifeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type { RootStackParamList } from '../types/navigation.types';
import { formatCurrency, formatShortDate } from '../utils/format';

type Props = NativeStackScreenProps<RootStackParamList, 'GlobalSearch'>;

const ENTITY_ICON: Record<GlobalSearchEntity, AppIconName> = {
  transaction: 'transactions',
  group: 'users',
  task: 'tasks',
  habit: 'habits',
  note: 'notes',
  goal: 'goals',
  event: 'calendar',
};

const ENTITY_FILTERS: Array<{ id: GlobalSearchEntity | 'all'; label: string }> =
  [
    { id: 'all', label: 'All' },
    { id: 'transaction', label: 'Finance' },
    { id: 'group', label: 'Groups' },
    { id: 'task', label: 'Tasks' },
    { id: 'habit', label: 'Habits' },
    { id: 'note', label: 'Notes' },
    { id: 'goal', label: 'Goals' },
    { id: 'event', label: 'Events' },
  ];

export function GlobalSearchScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { transactions, categories, preferences } = useFinance();
  const { groups, groupExpenses } = useGroups();
  const { tasks, habits, notes, goals, events } = useLife();

  const [query, setQuery] = useState('');
  const [entityFilter, setEntityFilter] = useState<GlobalSearchEntity | 'all'>(
    'all',
  );

  const results = useMemo(() => {
    const raw = runGlobalSearch({
      query,
      transactions,
      groups,
      groupExpenses,
      tasks,
      habits,
      notes,
      goals,
      events,
      categories,
    });
    return entityFilter === 'all'
      ? raw
      : raw.filter(r => r.entity === entityFilter);
  }, [
    categories,
    entityFilter,
    events,
    goals,
    groupExpenses,
    groups,
    habits,
    notes,
    query,
    tasks,
    transactions,
  ]);

  const handleOpenResult = (entity: GlobalSearchEntity, id: string) => {
    if (entity === 'transaction') {
      navigation.navigate('TransactionDetail', { transactionId: id });
    } else if (entity === 'group') {
      navigation.navigate('GroupDetail', { groupId: id });
    } else if (entity === 'task') {
      navigation.navigate('Tasks');
    } else if (entity === 'habit') {
      navigation.navigate('Habits');
    } else if (entity === 'note') {
      navigation.navigate('Notes');
    } else if (entity === 'goal') {
      navigation.navigate('Goals');
    } else {
      navigation.navigate('Calendar');
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        title="Global Search"
        subtitle="Transactions, groups, tasks, habits, notes, goals & events"
        showBack
        onBack={() => navigation.goBack()}
      />

      <View style={{ marginBottom: spacing.sm }}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search anything across Avora…"
        />
      </View>

      <View style={[styles.chipRow, { marginBottom: spacing.md }]}>
        {ENTITY_FILTERS.map(f => {
          const active = entityFilter === f.id;
          return (
            <Pressable
              key={f.id}
              onPress={() => setEntityFilter(f.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  { color: active ? colors.onPrimary : colors.textSecondary },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {!query.trim() ? (
        <EmptyState
          icon="search"
          title="Search your local workspace"
          description="Type a keyword, merchant, tag, task name, note title, or goal to filter everything instantly."
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon="search"
          title="No matches found"
          description={`Nothing matched "${query.trim()}" in the selected scope.`}
        />
      ) : (
        results.map(item => (
          <AppCard
            key={`${item.entity}:${item.id}`}
            onPress={() => handleOpenResult(item.entity, item.id)}
          >
            <View style={styles.row}>
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: colors.primarySoft,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <AppIcon
                  name={ENTITY_ICON[item.entity]}
                  size={16}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodyStrong, { color: colors.text }]}>
                  {item.title}
                </Text>
                <Text style={[typography.micro, { color: colors.textMuted }]}>
                  {item.subtitle}
                  {item.dateIso ? ` • ${formatShortDate(item.dateIso)}` : ''}
                </Text>
              </View>
              {typeof item.amount === 'number' ? (
                <Text style={[typography.amountRow, { color: colors.text }]}>
                  {formatCurrency(item.amount, preferences.currency)}
                </Text>
              ) : (
                <AppIcon
                  name="chevron-right"
                  size={15}
                  color={colors.textMuted}
                />
              )}
            </View>
          </AppCard>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, paddingHorizontal: 11, paddingVertical: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBadge: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
