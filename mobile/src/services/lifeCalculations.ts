import type {
  Category,
  RecurringRule,
  Transaction,
} from '../types/finance.types';
import type {
  CalendarEvent,
  FirstDayOfWeek,
  GoalItem,
  HabitItem,
  HabitLog,
  NoteItem,
  TaskItem,
} from '../types/life.types';

export function toDateKey(isoOrDate: string | Date): string {
  if (typeof isoOrDate === 'string') {
    return isoOrDate.slice(0, 10);
  }
  const y = isoOrDate.getFullYear();
  const m = String(isoOrDate.getMonth() + 1).padStart(2, '0');
  const d = String(isoOrDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return toDateKey(dt);
}

const PRIORITY_WEIGHT: Record<TaskItem['priority'], number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export type TasksSummary = {
  pendingCount: number;
  completedCount: number;
  overdueCount: number;
  dueTodayCount: number;
  completionRatePercent: number;
  orderedPending: TaskItem[];
};

export function getTasksSummary(
  tasks: TaskItem[],
  now = new Date(),
): TasksSummary {
  const todayKey = toDateKey(now);
  const pending: TaskItem[] = [];
  const completed: TaskItem[] = [];
  let overdueCount = 0;
  let dueTodayCount = 0;

  for (const t of tasks) {
    if (t.deletedAtUtc) continue;
    if (t.status === 'completed') {
      completed.push(t);
    } else {
      pending.push(t);
      if (t.dueAtIso) {
        const dueKey = toDateKey(t.dueAtIso);
        if (dueKey < todayKey) overdueCount += 1;
        else if (dueKey === todayKey) dueTodayCount += 1;
      }
    }
  }

  pending.sort((a, b) => {
    const pDiff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
    if (pDiff !== 0) return pDiff;
    if (a.dueAtIso && b.dueAtIso) {
      return a.dueAtIso.localeCompare(b.dueAtIso);
    }
    if (a.dueAtIso) return -1;
    if (b.dueAtIso) return 1;
    return b.createdAtUtc.localeCompare(a.createdAtUtc);
  });

  const total = pending.length + completed.length;
  const completionRatePercent =
    total > 0 ? Math.round((completed.length / total) * 100) : 0;

  return {
    pendingCount: pending.length,
    completedCount: completed.length,
    overdueCount,
    dueTodayCount,
    completionRatePercent,
    orderedPending: pending,
  };
}

export type HabitStats = {
  todayCount: number;
  todayCompleted: boolean;
  currentStreak: number;
  bestStreak: number;
  completionRate30d: number;
  weeklyDots: Array<{ dateKey: string; label: string; completed: boolean }>;
};

const SHORT_DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function getHabitStats(
  habit: HabitItem,
  logs: HabitLog[],
  now = new Date(),
): HabitStats {
  const todayKey = toDateKey(now);
  const dayCounts = new Map<string, number>();
  for (const log of logs) {
    if (log.deletedAtUtc || log.habitId !== habit.id) continue;
    dayCounts.set(log.dateKey, (dayCounts.get(log.dateKey) ?? 0) + log.count);
  }

  const target = Math.max(1, habit.targetPerPeriod || 1);
  const todayCount = dayCounts.get(todayKey) ?? 0;
  const todayCompleted = todayCount >= target;

  // Current streak (counts consecutively ending today or yesterday if today not logged yet)
  let currentStreak = 0;
  let cursor = todayCompleted ? todayKey : addDaysToKey(todayKey, -1);
  for (let i = 0; i < 365; i++) {
    if ((dayCounts.get(cursor) ?? 0) >= target) {
      currentStreak += 1;
      cursor = addDaysToKey(cursor, -1);
    } else {
      break;
    }
  }

  // Best streak over recorded history (sorted keys)
  const completedKeys = Array.from(dayCounts.entries())
    .filter(([, count]) => count >= target)
    .map(([key]) => key)
    .sort();
  let bestStreak = 0;
  let run = 0;
  let prevKey: string | null = null;
  for (const key of completedKeys) {
    if (prevKey && addDaysToKey(prevKey, 1) === key) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevKey = key;
  }

  // Last 7 days dots + 30d rate
  const weeklyDots: HabitStats['weeklyDots'] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const key = addDaysToKey(todayKey, -offset);
    const [y, m, d] = key.split('-').map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    weeklyDots.push({
      dateKey: key,
      label: SHORT_DAY_LABELS[dow] ?? '',
      completed: (dayCounts.get(key) ?? 0) >= target,
    });
  }

  let completedIn30d = 0;
  for (let offset = 0; offset < 30; offset++) {
    const key = addDaysToKey(todayKey, -offset);
    if ((dayCounts.get(key) ?? 0) >= target) {
      completedIn30d += 1;
    }
  }
  const completionRate30d = Math.round((completedIn30d / 30) * 100);

  return {
    todayCount,
    todayCompleted,
    currentStreak,
    bestStreak,
    completionRate30d,
    weeklyDots,
  };
}

export type GoalProgress = {
  percent: number;
  remainingAmount: number;
  isCompleted: boolean;
};

export function getGoalProgress(goal: GoalItem): GoalProgress {
  const target = Math.max(0.01, goal.targetAmount);
  const rawPct = (goal.currentAmount / target) * 100;
  const percent = Math.max(0, Math.min(100, Math.round(rawPct)));
  const remainingAmount = Math.max(0, goal.targetAmount - goal.currentAmount);
  return {
    percent,
    remainingAmount,
    isCompleted: goal.isCompleted || goal.currentAmount >= goal.targetAmount,
  };
}

export type TimelineEntry = {
  id: string;
  source: 'event' | 'task' | 'recurring' | 'transaction';
  title: string;
  subtitle: string;
  timeIso: string;
  color: string;
  completed?: boolean;
};

export function getCombinedCalendarAgenda(params: {
  dateKey: string;
  events: CalendarEvent[];
  tasks: TaskItem[];
  recurringRules: RecurringRule[];
  transactions: Transaction[];
}): TimelineEntry[] {
  const items: TimelineEntry[] = [];

  for (const ev of params.events) {
    if (ev.deletedAtUtc) continue;
    if (toDateKey(ev.dateIso) === params.dateKey) {
      items.push({
        id: `ev:${ev.id}`,
        source: 'event',
        title: ev.title,
        subtitle: ev.allDay ? `All day • ${ev.category}` : ev.category,
        timeIso: ev.dateIso,
        color: ev.color,
      });
    }
  }

  for (const task of params.tasks) {
    if (task.deletedAtUtc || !task.dueAtIso) continue;
    if (toDateKey(task.dueAtIso) === params.dateKey) {
      items.push({
        id: `task:${task.id}`,
        source: 'task',
        title: task.title,
        subtitle: `Task • ${task.priority}`,
        timeIso: task.dueAtIso,
        color: task.status === 'completed' ? '#10B981' : '#F59E0B',
        completed: task.status === 'completed',
      });
    }
  }

  for (const rule of params.recurringRules) {
    if (rule.deletedAtUtc || !rule.isActive) continue;
    if (toDateKey(rule.nextDueDateIso) === params.dateKey) {
      items.push({
        id: `rec:${rule.id}`,
        source: 'recurring',
        title: rule.title,
        subtitle: `Recurring ${rule.type} • ${rule.amount}`,
        timeIso: rule.nextDueDateIso,
        color: rule.type === 'income' ? '#10B981' : '#EF4444',
      });
    }
  }

  for (const tx of params.transactions) {
    if (tx.deletedAtUtc) continue;
    if (toDateKey(tx.occurredAtIso) === params.dateKey) {
      items.push({
        id: `tx:${tx.id}`,
        source: 'transaction',
        title: tx.title,
        subtitle: `${tx.type === 'expense' ? 'Expense' : 'Income'} • ${
          tx.amount
        }`,
        timeIso: tx.occurredAtIso,
        color: tx.type === 'income' ? '#10B981' : '#6366F1',
      });
    }
  }

  return items.sort((a, b) => a.timeIso.localeCompare(b.timeIso));
}

export type CalendarGridCell = {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
};

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  firstDayOfWeek: FirstDayOfWeek,
): CalendarGridCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startDow = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const offset =
    firstDayOfWeek === 'monday'
      ? startDow === 0
        ? 6
        : startDow - 1
      : startDow;

  const cells: CalendarGridCell[] = [];
  const startDate = new Date(year, monthIndex, 1 - offset);
  for (let i = 0; i < 42; i++) {
    const dt = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i,
    );
    cells.push({
      dateKey: toDateKey(dt),
      dayNumber: dt.getDate(),
      inCurrentMonth: dt.getMonth() === monthIndex,
    });
  }
  return cells;
}

export type GlobalSearchEntity =
  | 'transaction'
  | 'group'
  | 'task'
  | 'habit'
  | 'note'
  | 'goal'
  | 'event';

export type GlobalSearchResult = {
  id: string;
  entity: GlobalSearchEntity;
  title: string;
  subtitle: string;
  dateIso?: string;
  amount?: number;
};

export function runGlobalSearch(params: {
  query: string;
  transactions: Transaction[];
  groups?: Array<{
    id: string;
    name: string;
    description: string;
    deletedAtUtc: string | null;
    members: Array<{ displayName: string }>;
  }>;
  groupExpenses?: Array<{
    id: string;
    groupId: string;
    title: string;
    totalAmount: number;
    notes: string;
    occurredAtIso: string;
    deletedAtUtc: string | null;
  }>;
  tasks: TaskItem[];
  habits: HabitItem[];
  notes: NoteItem[];
  goals: GoalItem[];
  events: CalendarEvent[];
  categories: Category[];
}): GlobalSearchResult[] {
  const q = params.query.trim().toLowerCase();
  if (!q) return [];

  const catMap = new Map(params.categories.map(c => [c.id, c.name]));
  const results: GlobalSearchResult[] = [];
  const groupNameMap = new Map((params.groups ?? []).map(g => [g.id, g.name]));

  for (const grp of params.groups ?? []) {
    if (grp.deletedAtUtc) continue;
    const membersText = grp.members.map(m => m.displayName).join(' ');
    const hay = `${grp.name} ${grp.description} ${membersText}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        id: grp.id,
        entity: 'group',
        title: grp.name,
        subtitle: `Group • ${grp.members.length} member${
          grp.members.length === 1 ? '' : 's'
        }`,
      });
    }
  }

  for (const ge of params.groupExpenses ?? []) {
    if (ge.deletedAtUtc) continue;
    const gName = groupNameMap.get(ge.groupId) ?? 'Group';
    const hay = `${ge.title} ${ge.notes} ${gName}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        id: ge.groupId,
        entity: 'group',
        title: ge.title,
        subtitle: `Split in ${gName}`,
        dateIso: ge.occurredAtIso,
        amount: ge.totalAmount,
      });
    }
  }

  for (const tx of params.transactions) {
    if (tx.deletedAtUtc) continue;
    const catName = catMap.get(tx.categoryId) ?? '';
    const hay = `${tx.title} ${tx.merchant} ${
      tx.notes
    } ${catName} ${tx.tags.join(' ')}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        id: tx.id,
        entity: 'transaction',
        title: tx.title,
        subtitle: `${
          tx.type === 'expense' ? 'Expense' : 'Income'
        } • ${catName}`,
        dateIso: tx.occurredAtIso,
        amount: tx.amount,
      });
    }
  }

  for (const task of params.tasks) {
    if (task.deletedAtUtc) continue;
    const hay = `${task.title} ${task.notes} ${task.category}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        id: task.id,
        entity: 'task',
        title: task.title,
        subtitle: `Task • ${task.status} • ${task.priority}`,
        dateIso: task.dueAtIso ?? task.createdAtUtc,
      });
    }
  }

  for (const habit of params.habits) {
    if (habit.deletedAtUtc) continue;
    const hay =
      `${habit.title} ${habit.description} ${habit.category}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        id: habit.id,
        entity: 'habit',
        title: habit.title,
        subtitle: `Habit • ${habit.frequency}`,
      });
    }
  }

  for (const note of params.notes) {
    if (note.deletedAtUtc) continue;
    const hay = `${note.title} ${note.content} ${
      note.category
    } ${note.tags.join(' ')}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        id: note.id,
        entity: 'note',
        title: note.title || 'Untitled Note',
        subtitle: `Note • ${note.category}`,
        dateIso: note.updatedAtUtc,
      });
    }
  }

  for (const goal of params.goals) {
    if (goal.deletedAtUtc) continue;
    const hay = `${goal.title} ${goal.description}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        id: goal.id,
        entity: 'goal',
        title: goal.title,
        subtitle: `Goal • ${goal.currentAmount}/${goal.targetAmount}`,
        dateIso: goal.deadlineIso ?? goal.updatedAtUtc,
      });
    }
  }

  for (const ev of params.events) {
    if (ev.deletedAtUtc) continue;
    const hay = `${ev.title} ${ev.notes} ${ev.category}`.toLowerCase();
    if (hay.includes(q)) {
      results.push({
        id: ev.id,
        entity: 'event',
        title: ev.title,
        subtitle: `Calendar • ${ev.category}`,
        dateIso: ev.dateIso,
      });
    }
  }

  return results;
}

export type ProductivityAnalytics = {
  activeHabitsCount: number;
  habitsCompletedToday: number;
  averageHabitRate30d: number;
  highestHabitStreak: number;
  tasksTotal: number;
  tasksCompleted: number;
  tasksOverdue: number;
  taskCompletionPercent: number;
  goalsTotal: number;
  goalsCompleted: number;
  totalGoalSaved: number;
  totalGoalTarget: number;
  insights: string[];
};

export function getProductivityAnalytics(params: {
  tasks: TaskItem[];
  habits: HabitItem[];
  habitLogs: HabitLog[];
  goals: GoalItem[];
  now?: Date;
}): ProductivityAnalytics {
  const now = params.now ?? new Date();
  const tasksSum = getTasksSummary(params.tasks, now);
  const activeHabits = params.habits.filter(
    h => !h.deletedAtUtc && !h.isArchived,
  );

  let habitsCompletedToday = 0;
  let rateSum = 0;
  let highestHabitStreak = 0;
  let topStreakHabitTitle = '';

  for (const habit of activeHabits) {
    const stats = getHabitStats(habit, params.habitLogs, now);
    if (stats.todayCompleted) habitsCompletedToday += 1;
    rateSum += stats.completionRate30d;
    if (stats.currentStreak > highestHabitStreak) {
      highestHabitStreak = stats.currentStreak;
      topStreakHabitTitle = habit.title;
    }
  }

  const activeGoals = params.goals.filter(g => !g.deletedAtUtc);
  const completedGoals = activeGoals.filter(
    g => getGoalProgress(g).isCompleted,
  );
  const totalGoalSaved = activeGoals.reduce((s, g) => s + g.currentAmount, 0);
  const totalGoalTarget = activeGoals.reduce((s, g) => s + g.targetAmount, 0);

  const insights: string[] = [];
  if (activeHabits.length > 0) {
    const avgRate = Math.round(rateSum / activeHabits.length);
    insights.push(
      `30-day habit consistency averages ${avgRate}% across ${activeHabits.length} active habit(s).`,
    );
    if (highestHabitStreak > 0) {
      insights.push(
        `Top active streak: "${topStreakHabitTitle}" at ${highestHabitStreak} day(s).`,
      );
    }
  } else {
    insights.push(
      'Create your first daily habit to track consistency and streaks.',
    );
  }

  if (tasksSum.overdueCount > 0) {
    insights.push(
      `You have ${tasksSum.overdueCount} overdue task(s) needing attention today.`,
    );
  } else if (tasksSum.pendingCount + tasksSum.completedCount > 0) {
    insights.push(
      `Task completion stands at ${tasksSum.completionRatePercent}% (${tasksSum.completedCount} completed).`,
    );
  }

  if (activeGoals.length > 0 && totalGoalTarget > 0) {
    const overallPct = Math.min(
      100,
      Math.round((totalGoalSaved / totalGoalTarget) * 100),
    );
    insights.push(
      `Goals are ${overallPct}% funded overall (${completedGoals.length}/${activeGoals.length} reached).`,
    );
  }

  return {
    activeHabitsCount: activeHabits.length,
    habitsCompletedToday,
    averageHabitRate30d:
      activeHabits.length > 0 ? Math.round(rateSum / activeHabits.length) : 0,
    highestHabitStreak,
    tasksTotal: tasksSum.pendingCount + tasksSum.completedCount,
    tasksCompleted: tasksSum.completedCount,
    tasksOverdue: tasksSum.overdueCount,
    taskCompletionPercent: tasksSum.completionRatePercent,
    goalsTotal: activeGoals.length,
    goalsCompleted: completedGoals.length,
    totalGoalSaved,
    totalGoalTarget,
    insights,
  };
}
