import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';
import { DEFAULT_NATIVE_RUNTIME_VERSION } from '../constants/otaConfig';
import { isActiveRecord } from '../services/financeCalculations';
import { addDaysToKey, toDateKey } from '../services/lifeCalculations';
import {
  applyStagedOtaUpdate,
  checkForOtaUpdate,
  confirmBootSuccess,
  downloadAndStageOtaUpdate,
  getNativeOtaStatus,
  isNativeOtaSupported,
} from '../services/otaUpdate.service';
import type { OtaManifest } from '../types/life.types';
import { APP_VERSION } from '../shared/appInfo';
import {
  dbCollection,
  initializeDatabase,
  listDeletedRecords,
  purgeDeletedRecord,
  restoreDeletedRecord,
} from '../storage/database';
import type {
  CalendarEvent,
  DeletedRecordEntity,
  DeletedRecordSummary,
  GoalItem,
  HabitItem,
  HabitLog,
  NoteItem,
  OtaState,
  TaskItem,
  TaskRecurring,
} from '../types/life.types';
import { createId } from '../utils/id';
import { useFinance } from './FinanceContext';

export type TaskInput = {
  title: string;
  notes?: string;
  priority: TaskItem['priority'];
  category: string;
  dueAtIso: string | null;
  reminderAtIso?: string | null;
  recurring?: TaskRecurring;
};

export type HabitInput = {
  title: string;
  description?: string;
  category: string;
  color: string;
  frequency: HabitItem['frequency'];
  targetPerPeriod?: number;
  reminderTime?: string | null;
};

export type EventInput = {
  title: string;
  notes?: string;
  dateIso: string;
  endDateIso?: string | null;
  allDay?: boolean;
  kind: CalendarEvent['kind'];
  category: string;
  reminderAtIso?: string | null;
  color: string;
};

export type NoteInput = {
  title: string;
  content: string;
  category: string;
  tags?: string[];
  isPinned?: boolean;
  color?: string;
};

export type GoalInput = {
  title: string;
  description?: string;
  kind: GoalItem['kind'];
  targetAmount: number;
  currentAmount?: number;
  unitLabel?: string;
  deadlineIso?: string | null;
  color: string;
};

function advanceIsoByTaskRecurring(
  iso: string | null,
  recurring: TaskRecurring,
): string | null {
  const baseKey = iso ? toDateKey(iso) : toDateKey(new Date());
  if (recurring === 'daily') return `${addDaysToKey(baseKey, 1)}T09:00:00.000Z`;
  if (recurring === 'weekly')
    return `${addDaysToKey(baseKey, 7)}T09:00:00.000Z`;
  if (recurring === 'monthly') {
    const [y, m, d] = baseKey.split('-').map(Number);
    const next = new Date(y, m || 1, d || 1);
    return `${toDateKey(next)}T09:00:00.000Z`;
  }
  return null;
}

export type LifeContextValue = {
  isReady: boolean;
  tasks: TaskItem[];
  habits: HabitItem[];
  habitLogs: HabitLog[];
  events: CalendarEvent[];
  notes: NoteItem[];
  goals: GoalItem[];
  deletedRecords: DeletedRecordSummary[];
  otaState: OtaState;
  addTask: (input: TaskInput) => Promise<TaskItem>;
  updateTask: (id: string, input: Partial<TaskInput>) => Promise<void>;
  toggleTaskStatus: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addHabit: (input: HabitInput) => Promise<HabitItem>;
  updateHabit: (id: string, input: Partial<HabitInput>) => Promise<void>;
  toggleHabitDate: (habitId: string, dateKey?: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  addEvent: (input: EventInput) => Promise<CalendarEvent>;
  updateEvent: (id: string, input: Partial<EventInput>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  addNote: (input: NoteInput) => Promise<NoteItem>;
  updateNote: (id: string, input: Partial<NoteInput>) => Promise<void>;
  togglePinNote: (id: string) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  addGoal: (input: GoalInput) => Promise<GoalItem>;
  updateGoal: (id: string, input: Partial<GoalInput>) => Promise<void>;
  contributeToGoal: (id: string, deltaAmount: number) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  refreshLifeData: () => Promise<void>;
  restoreTrashRecord: (
    entity: DeletedRecordEntity,
    id: string,
  ) => Promise<void>;
  purgeTrashRecord: (entity: DeletedRecordEntity, id: string) => Promise<void>;
  checkOtaUpdates: (silent?: boolean) => Promise<void>;
  downloadOtaUpdate: () => Promise<void>;
  applyOtaUpdate: () => Promise<void>;
};

const LifeContext = createContext<LifeContextValue | null>(null);

export function LifeProvider({ children }: PropsWithChildren) {
  const { reloadDatabase } = useFinance();
  const [isReady, setIsReady] = useState(false);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [deletedRecords, setDeletedRecords] = useState<DeletedRecordSummary[]>(
    [],
  );

  const [otaState, setOtaState] = useState<OtaState>({
    currentVersion: APP_VERSION,
    nativeRuntimeVersion: DEFAULT_NATIVE_RUNTIME_VERSION,
    installedOtaVersion: null,
    lastCheckedAtUtc: null,
    status: 'idle',
    downloadProgress: 0,
    availableManifest: null,
    errorMessage: null,
  });

  const startupCheckedRef = useRef(false);
  const checkingRef = useRef(false);
  const stagedVersionRef = useRef<string | null>(null);
  const autoAttemptedVersionRef = useRef<string | null>(null);

  const refreshLifeData = useCallback(async () => {
    const [snap, deleted] = await Promise.all([
      initializeDatabase(),
      listDeletedRecords(),
    ]);
    setTasks(snap.tasks);
    setHabits(snap.habits);
    setHabitLogs(snap.habitLogs);
    setEvents(snap.events);
    setNotes(snap.notes);
    setGoals(snap.goals);
    setDeletedRecords(deleted);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await refreshLifeData();
      await confirmBootSuccess();
      const nativeStatus = await getNativeOtaStatus();
      if (!mounted) return;
      setOtaState(prev => ({
        ...prev,
        currentVersion: nativeStatus.nativeAppVersion || APP_VERSION,
        nativeRuntimeVersion:
          nativeStatus.nativeRuntimeVersion || DEFAULT_NATIVE_RUNTIME_VERSION,
        installedOtaVersion: nativeStatus.otaVersion || null,
        errorMessage: nativeStatus.lastError || null,
      }));
      setIsReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, [refreshLifeData]);

  const stageManifestUpdate = useCallback(
    async (manifest: OtaManifest, silent = false) => {
      setOtaState(prev => ({
        ...prev,
        availableManifest: manifest,
        status: 'downloading',
        downloadProgress: 0,
        errorMessage: null,
      }));
      try {
        const outcome = await downloadAndStageOtaUpdate({
          manifest,
          onProgress: progress =>
            setOtaState(prev => ({ ...prev, downloadProgress: progress })),
        });
        if (outcome === 'ota_staged') {
          stagedVersionRef.current = manifest.otaVersion;
          setOtaState(prev => ({
            ...prev,
            availableManifest: manifest,
            status: 'ready',
            downloadProgress: 1,
            errorMessage: null,
          }));
        } else if (outcome === 'permission_required') {
          stagedVersionRef.current = manifest.otaVersion;
          setOtaState(prev => ({
            ...prev,
            availableManifest: manifest,
            status: 'ready',
            downloadProgress: 1,
            errorMessage:
              'Allow "Install unknown apps" for Avora, then tap Install Update below.',
          }));
        } else {
          setOtaState(prev => ({
            ...prev,
            availableManifest: manifest,
            status: 'available',
            downloadProgress: 0,
            errorMessage: null,
          }));
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Could not download update. Please try again.';
        setOtaState(prev => ({
          ...prev,
          availableManifest: manifest,
          status: silent ? 'available' : 'error',
          downloadProgress: 0,
          errorMessage: silent ? null : msg,
        }));
      }
    },
    [],
  );

  const checkOtaUpdates = useCallback(
    async (silent = false) => {
      if (checkingRef.current) return;
      checkingRef.current = true;
      setOtaState(prev => ({
        ...prev,
        status:
          stagedVersionRef.current && prev.status === 'ready'
            ? 'ready'
            : 'checking',
        errorMessage: null,
      }));
      try {
        const res = await checkForOtaUpdate({
          nativeAppVersion: otaState.currentVersion || APP_VERSION,
          nativeRuntimeVersion: otaState.nativeRuntimeVersion,
          installedOtaVersion: otaState.installedOtaVersion,
        });
        const stagedVer = stagedVersionRef.current;
        if (
          res.isUpdateAvailable &&
          res.manifest &&
          stagedVer === res.manifest.otaVersion
        ) {
          setOtaState(prev => ({
            ...prev,
            lastCheckedAtUtc: new Date().toISOString(),
            availableManifest: res.manifest,
            status: 'ready',
            downloadProgress: 1,
          }));
          return;
        }

        setOtaState(prev => ({
          ...prev,
          lastCheckedAtUtc: new Date().toISOString(),
          availableManifest: res.manifest,
          status: res.isUpdateAvailable ? 'available' : 'up_to_date',
          errorMessage: null,
        }));

        // Automatically download & verify compatible OTA updates in the background
        // so users who haven't manually updated stay current seamlessly without losing data.
        if (
          res.isUpdateAvailable &&
          res.manifest?.updateKind === 'ota' &&
          isNativeOtaSupported() &&
          autoAttemptedVersionRef.current !== res.manifest.otaVersion
        ) {
          autoAttemptedVersionRef.current = res.manifest.otaVersion;
          await stageManifestUpdate(res.manifest, silent);
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to check for updates right now.';
        setOtaState(prev => ({
          ...prev,
          lastCheckedAtUtc: new Date().toISOString(),
          status: silent ? 'idle' : 'error',
          errorMessage: silent ? null : msg,
        }));
      } finally {
        checkingRef.current = false;
      }
    },
    [
      otaState.currentVersion,
      otaState.installedOtaVersion,
      otaState.nativeRuntimeVersion,
      stageManifestUpdate,
    ],
  );

  useEffect(() => {
    if (!isReady || startupCheckedRef.current) return;
    startupCheckedRef.current = true;
    checkOtaUpdates(true).catch(() => undefined);
  }, [checkOtaUpdates, isReady]);

  useEffect(() => {
    if (!isReady) return;
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState !== 'active') return;
      const last = otaState.lastCheckedAtUtc
        ? new Date(otaState.lastCheckedAtUtc).getTime()
        : 0;
      if (Date.now() - last > 5 * 60 * 1000) {
        checkOtaUpdates(true).catch(() => undefined);
      }
    });
    return () => sub.remove();
  }, [checkOtaUpdates, isReady, otaState.lastCheckedAtUtc]);

  const downloadOtaUpdate = useCallback(async () => {
    const manifest = otaState.availableManifest;
    if (!manifest) return;
    if (otaState.status === 'downloading') {
      return;
    }
    if (
      stagedVersionRef.current === manifest.otaVersion &&
      otaState.status === 'ready'
    ) {
      return;
    }
    await stageManifestUpdate(manifest, false);
  }, [otaState.availableManifest, otaState.status, stageManifestUpdate]);

  const applyOtaUpdate = useCallback(async () => {
    await applyStagedOtaUpdate(otaState.availableManifest);
  }, [otaState.availableManifest]);

  // Tasks CRUD
  const addTask = useCallback(
    async (input: TaskInput): Promise<TaskItem> => {
      const now = new Date().toISOString();
      const record: TaskItem = {
        id: createId('tsk'),
        title: input.title.trim(),
        notes: (input.notes ?? '').trim(),
        priority: input.priority,
        status: 'pending',
        category: input.category.trim() || 'Personal',
        dueAtIso: input.dueAtIso,
        reminderAtIso: input.reminderAtIso ?? null,
        recurring: input.recurring ?? 'none',
        completedAtUtc: null,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const next = [record, ...tasks];
      setTasks(next);
      await dbCollection.saveTasks(next);
      return record;
    },
    [tasks],
  );

  const updateTask = useCallback(
    async (id: string, input: Partial<TaskInput>) => {
      const now = new Date().toISOString();
      const next = tasks.map(t =>
        t.id === id
          ? {
              ...t,
              ...input,
              title: input.title !== undefined ? input.title.trim() : t.title,
              notes: input.notes !== undefined ? input.notes.trim() : t.notes,
              updatedAtUtc: now,
            }
          : t,
      );
      setTasks(next);
      await dbCollection.saveTasks(next);
    },
    [tasks],
  );

  const toggleTaskStatus = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      let spawnedRecurring: TaskItem | null = null;
      const next = tasks.map(t => {
        if (t.id !== id) return t;
        const nextStatus: TaskItem['status'] =
          t.status === 'completed' ? 'pending' : 'completed';
        if (nextStatus === 'completed' && t.recurring !== 'none') {
          spawnedRecurring = {
            ...t,
            id: createId('tsk'),
            status: 'pending',
            dueAtIso: advanceIsoByTaskRecurring(t.dueAtIso, t.recurring),
            completedAtUtc: null,
            createdAtUtc: now,
            updatedAtUtc: now,
          };
        }
        return {
          ...t,
          status: nextStatus,
          completedAtUtc: nextStatus === 'completed' ? now : null,
          updatedAtUtc: now,
        };
      });
      const finalList = spawnedRecurring ? [spawnedRecurring, ...next] : next;
      setTasks(finalList);
      await dbCollection.saveTasks(finalList);
    },
    [tasks],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const next = tasks.map(t =>
        t.id === id ? { ...t, deletedAtUtc: now, updatedAtUtc: now } : t,
      );
      setTasks(next);
      await dbCollection.saveTasks(next);
      setDeletedRecords(await listDeletedRecords());
    },
    [tasks],
  );

  // Habits CRUD
  const addHabit = useCallback(
    async (input: HabitInput): Promise<HabitItem> => {
      const now = new Date().toISOString();
      const record: HabitItem = {
        id: createId('hab'),
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        category: input.category.trim() || 'Wellness',
        color: input.color,
        frequency: input.frequency,
        targetPerPeriod: Math.max(1, input.targetPerPeriod ?? 1),
        reminderTime: input.reminderTime ?? null,
        isArchived: false,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const next = [record, ...habits];
      setHabits(next);
      await dbCollection.saveHabits(next);
      return record;
    },
    [habits],
  );

  const updateHabit = useCallback(
    async (id: string, input: Partial<HabitInput>) => {
      const now = new Date().toISOString();
      const next = habits.map(h =>
        h.id === id ? { ...h, ...input, updatedAtUtc: now } : h,
      );
      setHabits(next);
      await dbCollection.saveHabits(next);
    },
    [habits],
  );

  const toggleHabitDate = useCallback(
    async (habitId: string, dateKey = toDateKey(new Date())) => {
      const now = new Date().toISOString();
      const habit = habits.find(h => h.id === habitId);
      const target = Math.max(1, habit?.targetPerPeriod ?? 1);
      const existing = habitLogs.find(
        l => l.habitId === habitId && l.dateKey === dateKey && !l.deletedAtUtc,
      );

      let nextLogs: HabitLog[];
      if (existing) {
        const nextCount = existing.count >= target ? 0 : existing.count + 1;
        nextLogs = habitLogs.map(l =>
          l.id === existing.id
            ? { ...l, count: nextCount, updatedAtUtc: now }
            : l,
        );
      } else {
        const created: HabitLog = {
          id: createId('hlog'),
          habitId,
          dateKey,
          count: 1,
          notes: '',
          createdAtUtc: now,
          updatedAtUtc: now,
          deletedAtUtc: null,
          syncStatus: 'local',
        };
        nextLogs = [created, ...habitLogs];
      }
      setHabitLogs(nextLogs);
      await dbCollection.saveHabitLogs(nextLogs);
    },
    [habitLogs, habits],
  );

  const deleteHabit = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const next = habits.map(h =>
        h.id === id ? { ...h, deletedAtUtc: now, updatedAtUtc: now } : h,
      );
      setHabits(next);
      await dbCollection.saveHabits(next);
      setDeletedRecords(await listDeletedRecords());
    },
    [habits],
  );

  // Events CRUD
  const addEvent = useCallback(
    async (input: EventInput): Promise<CalendarEvent> => {
      const now = new Date().toISOString();
      const record: CalendarEvent = {
        id: createId('evt'),
        title: input.title.trim(),
        notes: (input.notes ?? '').trim(),
        dateIso: input.dateIso,
        endDateIso: input.endDateIso ?? null,
        allDay: Boolean(input.allDay ?? true),
        kind: input.kind,
        category: input.category.trim() || 'Schedule',
        reminderAtIso: input.reminderAtIso ?? null,
        color: input.color,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const next = [record, ...events];
      setEvents(next);
      await dbCollection.saveEvents(next);
      return record;
    },
    [events],
  );

  const updateEvent = useCallback(
    async (id: string, input: Partial<EventInput>) => {
      const now = new Date().toISOString();
      const next = events.map(e =>
        e.id === id ? { ...e, ...input, updatedAtUtc: now } : e,
      );
      setEvents(next);
      await dbCollection.saveEvents(next);
    },
    [events],
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const next = events.map(e =>
        e.id === id ? { ...e, deletedAtUtc: now, updatedAtUtc: now } : e,
      );
      setEvents(next);
      await dbCollection.saveEvents(next);
      setDeletedRecords(await listDeletedRecords());
    },
    [events],
  );

  // Notes CRUD
  const addNote = useCallback(
    async (input: NoteInput): Promise<NoteItem> => {
      const now = new Date().toISOString();
      const record: NoteItem = {
        id: createId('not'),
        title: input.title.trim(),
        content: input.content,
        category: input.category.trim() || 'General',
        tags: input.tags ?? [],
        isPinned: Boolean(input.isPinned),
        color: input.color ?? '#0F766E',
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const next = [record, ...notes];
      setNotes(next);
      await dbCollection.saveNotes(next);
      return record;
    },
    [notes],
  );

  const updateNote = useCallback(
    async (id: string, input: Partial<NoteInput>) => {
      const now = new Date().toISOString();
      const next = notes.map(n =>
        n.id === id ? { ...n, ...input, updatedAtUtc: now } : n,
      );
      setNotes(next);
      await dbCollection.saveNotes(next);
    },
    [notes],
  );

  const togglePinNote = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const next = notes.map(n =>
        n.id === id ? { ...n, isPinned: !n.isPinned, updatedAtUtc: now } : n,
      );
      setNotes(next);
      await dbCollection.saveNotes(next);
    },
    [notes],
  );

  const deleteNote = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const next = notes.map(n =>
        n.id === id ? { ...n, deletedAtUtc: now, updatedAtUtc: now } : n,
      );
      setNotes(next);
      await dbCollection.saveNotes(next);
      setDeletedRecords(await listDeletedRecords());
    },
    [notes],
  );

  // Goals CRUD
  const addGoal = useCallback(
    async (input: GoalInput): Promise<GoalItem> => {
      const now = new Date().toISOString();
      const targetAmount = Math.max(1, input.targetAmount);
      const currentAmount = Math.max(0, input.currentAmount ?? 0);
      const record: GoalItem = {
        id: createId('gol'),
        title: input.title.trim(),
        description: (input.description ?? '').trim(),
        kind: input.kind,
        targetAmount,
        currentAmount,
        unitLabel: input.unitLabel ?? '',
        deadlineIso: input.deadlineIso ?? null,
        color: input.color,
        isCompleted: currentAmount >= targetAmount,
        createdAtUtc: now,
        updatedAtUtc: now,
        deletedAtUtc: null,
        syncStatus: 'local',
      };
      const next = [record, ...goals];
      setGoals(next);
      await dbCollection.saveGoals(next);
      return record;
    },
    [goals],
  );

  const updateGoal = useCallback(
    async (id: string, input: Partial<GoalInput>) => {
      const now = new Date().toISOString();
      const next = goals.map(g => {
        if (g.id !== id) return g;
        const target = input.targetAmount ?? g.targetAmount;
        const current = input.currentAmount ?? g.currentAmount;
        return {
          ...g,
          ...input,
          targetAmount: target,
          currentAmount: current,
          isCompleted: current >= target,
          updatedAtUtc: now,
        };
      });
      setGoals(next);
      await dbCollection.saveGoals(next);
    },
    [goals],
  );

  const contributeToGoal = useCallback(
    async (id: string, deltaAmount: number) => {
      const now = new Date().toISOString();
      const next = goals.map(g => {
        if (g.id !== id) return g;
        const current = Math.max(0, g.currentAmount + deltaAmount);
        return {
          ...g,
          currentAmount: current,
          isCompleted: current >= g.targetAmount,
          updatedAtUtc: now,
        };
      });
      setGoals(next);
      await dbCollection.saveGoals(next);
    },
    [goals],
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      const now = new Date().toISOString();
      const next = goals.map(g =>
        g.id === id ? { ...g, deletedAtUtc: now, updatedAtUtc: now } : g,
      );
      setGoals(next);
      await dbCollection.saveGoals(next);
      setDeletedRecords(await listDeletedRecords());
    },
    [goals],
  );

  const restoreTrashRecord = useCallback(
    async (entity: DeletedRecordEntity, id: string) => {
      await restoreDeletedRecord(entity, id);
      await Promise.all([refreshLifeData(), reloadDatabase()]);
    },
    [refreshLifeData, reloadDatabase],
  );

  const purgeTrashRecord = useCallback(
    async (entity: DeletedRecordEntity, id: string) => {
      await purgeDeletedRecord(entity, id);
      setDeletedRecords(await listDeletedRecords());
    },
    [],
  );

  const activeTasks = useMemo(() => tasks.filter(isActiveRecord), [tasks]);
  const activeHabits = useMemo(() => habits.filter(isActiveRecord), [habits]);
  const activeHabitLogs = useMemo(
    () => habitLogs.filter(isActiveRecord),
    [habitLogs],
  );
  const activeEvents = useMemo(() => events.filter(isActiveRecord), [events]);
  const activeNotes = useMemo(() => notes.filter(isActiveRecord), [notes]);
  const activeGoals = useMemo(() => goals.filter(isActiveRecord), [goals]);

  const value = useMemo<LifeContextValue>(
    () => ({
      isReady,
      tasks: activeTasks,
      habits: activeHabits,
      habitLogs: activeHabitLogs,
      events: activeEvents,
      notes: activeNotes,
      goals: activeGoals,
      deletedRecords,
      otaState,
      addTask,
      updateTask,
      toggleTaskStatus,
      deleteTask,
      addHabit,
      updateHabit,
      toggleHabitDate,
      deleteHabit,
      addEvent,
      updateEvent,
      deleteEvent,
      addNote,
      updateNote,
      togglePinNote,
      deleteNote,
      addGoal,
      updateGoal,
      contributeToGoal,
      deleteGoal,
      refreshLifeData,
      restoreTrashRecord,
      purgeTrashRecord,
      checkOtaUpdates,
      downloadOtaUpdate,
      applyOtaUpdate,
    }),
    [
      isReady,
      activeTasks,
      activeHabits,
      activeHabitLogs,
      activeEvents,
      activeNotes,
      activeGoals,
      deletedRecords,
      otaState,
      addTask,
      updateTask,
      toggleTaskStatus,
      deleteTask,
      addHabit,
      updateHabit,
      toggleHabitDate,
      deleteHabit,
      addEvent,
      updateEvent,
      deleteEvent,
      addNote,
      updateNote,
      togglePinNote,
      deleteNote,
      addGoal,
      updateGoal,
      contributeToGoal,
      deleteGoal,
      refreshLifeData,
      restoreTrashRecord,
      purgeTrashRecord,
      checkOtaUpdates,
      downloadOtaUpdate,
      applyOtaUpdate,
    ],
  );

  return <LifeContext.Provider value={value}>{children}</LifeContext.Provider>;
}

export function useLife(): LifeContextValue {
  const ctx = useContext(LifeContext);
  if (!ctx) {
    throw new Error('useLife must be used inside LifeProvider');
  }
  return ctx;
}
