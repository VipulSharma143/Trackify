import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppButton } from '../components/common/AppButton';
import { AppCard } from '../components/common/AppCard';
import { AppHeader } from '../components/common/AppHeader';
import { AppIcon } from '../components/common/AppIcon';
import { BottomSheet } from '../components/common/BottomSheet';
import { ConfirmationDialog } from '../components/common/ConfirmationDialog';
import { DatePicker } from '../components/common/DatePicker';
import { EmptyState } from '../components/common/EmptyState';
import { InputField } from '../components/common/InputField';
import { SearchBar } from '../components/common/SearchBar';
import { ScreenContainer } from '../components/layout/ScreenContainer';
import { useLife } from '../context/LifeContext';
import { useToast } from '../context/ToastContext';
import { getTasksSummary, toDateKey } from '../services/lifeCalculations';
import { useTheme } from '../theme/ThemeContext';
import type {
  TaskItem,
  TaskPriority,
  TaskRecurring,
} from '../types/life.types';
import type { RootStackParamList } from '../types/navigation.types';
import { formatShortDate } from '../utils/format';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '../utils/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Tasks'>;

const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
const RECURRING_OPTS: TaskRecurring[] = ['none', 'daily', 'weekly', 'monthly'];
const TASK_CATEGORIES = ['Personal', 'Work', 'Finance', 'Health', 'Home'];

export function TasksScreen({ navigation }: Props): React.JSX.Element {
  const { colors, radius, spacing, typography } = useTheme();
  const { tasks, addTask, updateTask, toggleTaskStatus, deleteTask } =
    useLife();
  const { showToast } = useToast();

  const [filterTab, setFilterTab] = useState<'pending' | 'completed' | 'all'>(
    'pending',
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<TaskItem | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [category, setCategory] = useState('Personal');
  const [hasDueDate, setHasDueDate] = useState(true);
  const [dueAtIso, setDueAtIso] = useState(new Date().toISOString());
  const [hasReminder, setHasReminder] = useState(false);
  const [recurring, setRecurring] = useState<TaskRecurring>('none');
  const [errorText, setErrorText] = useState<string | null>(null);

  const summary = useMemo(() => getTasksSummary(tasks), [tasks]);
  const todayKey = toDateKey(new Date());

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter(t => {
        if (filterTab === 'pending' && t.status !== 'pending') return false;
        if (filterTab === 'completed' && t.status !== 'completed') return false;
        if (categoryFilter !== 'All' && t.category !== categoryFilter)
          return false;
        if (
          q &&
          !`${t.title} ${t.notes} ${t.category}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return b.updatedAtUtc.localeCompare(a.updatedAtUtc);
      });
  }, [categoryFilter, filterTab, search, tasks]);

  const openCreate = () => {
    setEditingTask(null);
    setTitle('');
    setNotes('');
    setPriority('medium');
    setCategory('Personal');
    setHasDueDate(true);
    setDueAtIso(new Date().toISOString());
    setHasReminder(false);
    setRecurring('none');
    setErrorText(null);
    setSheetOpen(true);
  };

  const openEdit = (task: TaskItem) => {
    setEditingTask(task);
    setTitle(task.title);
    setNotes(task.notes);
    setPriority(task.priority);
    setCategory(task.category);
    setHasDueDate(Boolean(task.dueAtIso));
    setDueAtIso(task.dueAtIso ?? new Date().toISOString());
    setHasReminder(Boolean(task.reminderAtIso));
    setRecurring(task.recurring);
    setErrorText(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setErrorText('Enter a task title.');
      return;
    }
    const payload = {
      title: title.trim(),
      notes: notes.trim(),
      priority,
      category,
      dueAtIso: hasDueDate ? dueAtIso : null,
      reminderAtIso: hasDueDate && hasReminder ? dueAtIso : null,
      recurring,
    };
    if (editingTask) {
      await updateTask(editingTask.id, payload);
      showToast({ message: 'Task updated.', kind: 'success' });
    } else {
      await addTask(payload);
      showToast({ message: 'Task created.', kind: 'success' });
    }
    triggerSuccessHaptic();
    setSheetOpen(false);
  };

  const priorityColor = (p: TaskPriority) => {
    if (p === 'urgent') return colors.danger;
    if (p === 'high') return colors.warning;
    if (p === 'medium') return colors.primary;
    return colors.textMuted;
  };

  return (
    <ScreenContainer screenId="life">
      <AppHeader
        title="Tasks"
        subtitle={`${summary.pendingCount} pending • ${summary.overdueCount} overdue`}
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <AppButton title="New" size="sm" icon="plus" onPress={openCreate} />
        }
      />

      <View style={[styles.kpiRow, { marginBottom: spacing.md }]}>
        {[
          {
            label: 'Pending',
            value: String(summary.pendingCount),
            tone: colors.text,
          },
          {
            label: 'Due Today',
            value: String(summary.dueTodayCount),
            tone: colors.primary,
          },
          {
            label: 'Overdue',
            value: String(summary.overdueCount),
            tone: summary.overdueCount > 0 ? colors.danger : colors.textMuted,
          },
          {
            label: 'Rate',
            value: `${summary.completionRatePercent}%`,
            tone: colors.success,
          },
        ].map(k => (
          <View
            key={k.label}
            style={[
              styles.kpiCell,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[typography.amountRow, { color: k.tone, fontSize: 16 }]}
            >
              {k.value}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.75}
              style={[
                typography.micro,
                { color: colors.textMuted, marginTop: 2 },
              ]}
            >
              {k.label}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ marginBottom: spacing.sm }}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search tasks, notes, categories…"
        />
      </View>

      <View style={[styles.tabsRow, { marginBottom: spacing.sm }]}>
        {(['pending', 'completed', 'all'] as const).map(tab => {
          const active = filterTab === tab;
          return (
            <Pressable
              key={tab}
              onPress={() => setFilterTab(tab)}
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
                  {
                    color: active ? colors.onPrimary : colors.textSecondary,
                    textTransform: 'capitalize',
                  },
                ]}
              >
                {tab}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.tabsRow, { marginBottom: spacing.md }]}>
        {['All', ...TASK_CATEGORIES].map(cat => {
          const active = categoryFilter === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setCategoryFilter(cat)}
              style={[
                styles.chip,
                {
                  backgroundColor: active
                    ? colors.surfaceElevated
                    : colors.surface,
                  borderColor: active ? colors.borderStrong : colors.border,
                  borderRadius: radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  typography.micro,
                  { color: active ? colors.text : colors.textMuted },
                ]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon="tasks"
          title="No tasks here"
          description="Create tasks with priority levels, due dates, and recurring schedules."
          actionLabel="Create Task"
          onAction={openCreate}
        />
      ) : (
        filteredTasks.map(task => {
          const done = task.status === 'completed';
          const isOverdue =
            !done && task.dueAtIso && toDateKey(task.dueAtIso) < todayKey;
          return (
            <AppCard key={task.id}>
              <View style={styles.taskRow}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: done }}
                  onPress={() => {
                    triggerSelectionHaptic();
                    toggleTaskStatus(task.id);
                  }}
                  style={[
                    styles.checkBox,
                    {
                      borderColor: done
                        ? colors.success
                        : priorityColor(task.priority),
                      backgroundColor: done ? colors.success : 'transparent',
                      borderRadius: radius.sm,
                    },
                  ]}
                >
                  {done ? (
                    <AppIcon name="check" size={14} color="#FFFFFF" />
                  ) : null}
                </Pressable>

                <Pressable
                  onPress={() => openEdit(task)}
                  style={styles.taskBody}
                >
                  <Text
                    style={[
                      typography.bodyStrong,
                      {
                        color: done ? colors.textMuted : colors.text,
                        textDecorationLine: done ? 'line-through' : 'none',
                      },
                    ]}
                  >
                    {task.title}
                  </Text>
                  <View style={styles.metaRow}>
                    <Text
                      style={[
                        typography.micro,
                        {
                          color: priorityColor(task.priority),
                          textTransform: 'uppercase',
                        },
                      ]}
                    >
                      {task.priority}
                    </Text>
                    <Text
                      style={[typography.micro, { color: colors.textMuted }]}
                    >
                      • {task.category}
                    </Text>
                    {task.dueAtIso ? (
                      <Text
                        style={[
                          typography.micro,
                          {
                            color: isOverdue ? colors.danger : colors.textMuted,
                          },
                        ]}
                      >
                        • {formatShortDate(task.dueAtIso)}
                      </Text>
                    ) : null}
                    {task.recurring !== 'none' ? (
                      <Text style={[typography.micro, { color: colors.info }]}>
                        • {task.recurring}
                      </Text>
                    ) : null}
                  </View>
                  {task.notes ? (
                    <Text
                      numberOfLines={2}
                      style={[
                        typography.caption,
                        { color: colors.textSecondary, marginTop: 4 },
                      ]}
                    >
                      {task.notes}
                    </Text>
                  ) : null}
                </Pressable>

                <Pressable
                  accessibilityLabel={`Delete ${task.title}`}
                  onPress={() => setConfirmDelete(task)}
                  style={styles.iconBtn}
                >
                  <AppIcon name="trash" size={16} color={colors.danger} />
                </Pressable>
              </View>
            </AppCard>
          );
        })
      )}

      <BottomSheet
        visible={sheetOpen}
        title={editingTask ? 'Edit Task' : 'New Task'}
        subtitle="Stay ahead of deadlines and routines"
        onClose={() => setSheetOpen(false)}
      >
        <InputField
          label="Title"
          value={title}
          onChangeText={val => {
            setTitle(val);
            setErrorText(null);
          }}
          placeholder="e.g. Pay electricity bill"
          error={errorText}
        />

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          PRIORITY
        </Text>
        <View style={[styles.tabsRow, { marginBottom: spacing.md }]}>
          {PRIORITIES.map(p => {
            const active = priority === p;
            return (
              <Pressable
                key={p}
                onPress={() => setPriority(p)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.micro,
                    {
                      color: active ? colors.primary : colors.textSecondary,
                      textTransform: 'capitalize',
                    },
                  ]}
                >
                  {p}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          CATEGORY
        </Text>
        <View style={[styles.tabsRow, { marginBottom: spacing.md }]}>
          {TASK_CATEGORIES.map(c => {
            const active = category === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? colors.primary
                      : colors.surfaceMuted,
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
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.switchRow, { marginBottom: spacing.sm }]}>
          <Text style={[typography.bodyStrong, { color: colors.text }]}>
            Schedule Due Date
          </Text>
          <Switch
            value={hasDueDate}
            onValueChange={setHasDueDate}
            trackColor={{ false: colors.borderStrong, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {hasDueDate ? (
          <>
            <DatePicker
              label="Due Date"
              valueIso={dueAtIso}
              onChangeIso={setDueAtIso}
              includeTime
            />
            <View style={[styles.switchRow, { marginVertical: spacing.sm }]}>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                Surface Reminder Alert
              </Text>
              <Switch
                value={hasReminder}
                onValueChange={setHasReminder}
                trackColor={{
                  false: colors.borderStrong,
                  true: colors.primary,
                }}
                thumbColor="#FFFFFF"
              />
            </View>
          </>
        ) : null}

        <Text
          style={[
            typography.label,
            styles.fieldLabel,
            { color: colors.textSecondary },
          ]}
        >
          RECURRING SCHEDULE
        </Text>
        <View style={[styles.tabsRow, { marginBottom: spacing.md }]}>
          {RECURRING_OPTS.map(opt => {
            const active = recurring === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => setRecurring(opt)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? colors.primarySoft
                      : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.micro,
                    {
                      color: active ? colors.primary : colors.textSecondary,
                      textTransform: 'capitalize',
                    },
                  ]}
                >
                  {opt}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <InputField
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional details…"
          multiline
          numberOfLines={3}
        />

        <AppButton
          title={editingTask ? 'Save Changes' : 'Create Task'}
          fullWidth
          onPress={handleSave}
        />
      </BottomSheet>

      <ConfirmationDialog
        visible={Boolean(confirmDelete)}
        title="Move Task to Trash?"
        message={`"${
          confirmDelete?.title ?? ''
        }" will be moved to Recently Deleted where you can restore it later.`}
        confirmLabel="Move to Trash"
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) {
            await deleteTask(confirmDelete.id);
            showToast({ message: 'Task moved to Trash.', kind: 'info' });
          }
          setConfirmDelete(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiCell: {
    flex: 1,
    minHeight: 62,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  taskRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  checkBox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  taskBody: { flex: 1 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  iconBtn: { padding: 6 },
  fieldLabel: { marginBottom: 6, letterSpacing: 0.8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
