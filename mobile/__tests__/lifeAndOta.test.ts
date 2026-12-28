import { PermissionsAndroid, Platform, Vibration } from 'react-native';
import { resolveAndroidOtaAsset } from '../src/utils/configureOtaAssets';
import {
  __resetHapticsPermissionCacheForTest,
  triggerSelectionHaptic,
} from '../src/utils/haptics';
import {
  GITHUB_OTA_MANIFEST_URL,
  GITHUB_REPO_MANIFEST_URL,
  isManifestApplicable,
  parseReleaseMarkdownNotes,
  validateOtaManifest,
} from '../src/constants/otaConfig';
import {
  applyBackupRestore,
  buildFinancialCsvExport,
  buildFullBackupBundle,
  validateAndAnalyzeBackup,
} from '../src/services/backup.service';
import {
  getCombinedCalendarAgenda,
  getGoalProgress,
  getHabitStats,
  getProductivityAnalytics,
  getTasksSummary,
  runGlobalSearch,
} from '../src/services/lifeCalculations';
import {
  sha256Base64UrlSync,
  createPinHash,
  verifyPinHash,
} from '../src/services/security.service';
import { mergeRecordArraysByIdAndTimestamp } from '../src/services/sync.service';
import {
  dbCollection,
  initializeDatabase,
  listDeletedRecords,
  purgeDeletedRecord,
  restoreDeletedRecord,
  runInTransaction,
  TABLE_NAMES,
} from '../src/storage/database';
import { storageDriver } from '../src/storage/storageDriver';
import type { Transaction } from '../src/types/finance.types';
import type {
  GoalItem,
  HabitItem,
  HabitLog,
  NoteItem,
  TaskItem,
} from '../src/types/life.types';

const NOW_ISO = '2026-12-10T10:00:00.000Z';

function makeTx(id: string, title: string, amount: number): Transaction {
  return {
    id,
    type: 'expense',
    title,
    amount,
    categoryId: 'cat_exp_food',
    paymentMethodId: 'pm_upi',
    occurredAtIso: NOW_ISO,
    notes: 'test',
    merchant: 'Cafe',
    tags: ['coffee'],
    recurringRuleId: null,
    createdAtUtc: NOW_ISO,
    updatedAtUtc: NOW_ISO,
    deletedAtUtc: null,
    syncStatus: 'local',
  };
}

beforeEach(async () => {
  await storageDriver.clear();
});

test('tasks, habits streak calculation, goals progress, and global search compute accurately', () => {
  const now = new Date('2026-12-10T10:00:00.000Z');
  const tasks: TaskItem[] = [
    {
      id: 't1',
      title: 'Pay rent',
      notes: 'Monthly',
      priority: 'urgent',
      status: 'pending',
      category: 'Finance',
      dueAtIso: '2026-12-09T09:00:00.000Z',
      reminderAtIso: null,
      recurring: 'monthly',
      completedAtUtc: null,
      createdAtUtc: NOW_ISO,
      updatedAtUtc: NOW_ISO,
      deletedAtUtc: null,
      syncStatus: 'local',
    },
    {
      id: 't2',
      title: 'Archive receipts',
      notes: '',
      priority: 'low',
      status: 'completed',
      category: 'Personal',
      dueAtIso: '2026-12-10T09:00:00.000Z',
      reminderAtIso: null,
      recurring: 'none',
      completedAtUtc: NOW_ISO,
      createdAtUtc: NOW_ISO,
      updatedAtUtc: NOW_ISO,
      deletedAtUtc: null,
      syncStatus: 'local',
    },
  ];
  const taskSummary = getTasksSummary(tasks, now);
  expect(taskSummary.pendingCount).toBe(1);
  expect(taskSummary.overdueCount).toBe(1);
  expect(taskSummary.completionRatePercent).toBe(50);

  const habit: HabitItem = {
    id: 'h1',
    title: 'Track spending',
    description: 'Log every purchase',
    category: 'Finance',
    color: '#059669',
    frequency: 'daily',
    targetPerPeriod: 1,
    reminderTime: null,
    isArchived: false,
    createdAtUtc: NOW_ISO,
    updatedAtUtc: NOW_ISO,
    deletedAtUtc: null,
    syncStatus: 'local',
  };
  const logs: HabitLog[] = ['2026-12-08', '2026-12-09', '2026-12-10'].map(
    (dateKey, i) => ({
      id: `hl_${i}`,
      habitId: 'h1',
      dateKey,
      count: 1,
      notes: '',
      createdAtUtc: NOW_ISO,
      updatedAtUtc: NOW_ISO,
      deletedAtUtc: null,
      syncStatus: 'local',
    }),
  );
  const hStats = getHabitStats(habit, logs, now);
  expect(hStats.todayCompleted).toBe(true);
  expect(hStats.currentStreak).toBe(3);
  expect(hStats.bestStreak).toBe(3);

  const goal: GoalItem = {
    id: 'g1',
    title: 'Emergency Fund',
    description: '',
    kind: 'savings',
    targetAmount: 10000,
    currentAmount: 2500,
    unitLabel: '',
    deadlineIso: null,
    color: '#2563EB',
    isCompleted: false,
    createdAtUtc: NOW_ISO,
    updatedAtUtc: NOW_ISO,
    deletedAtUtc: null,
    syncStatus: 'local',
  };
  expect(getGoalProgress(goal)).toEqual({
    percent: 25,
    remainingAmount: 7500,
    isCompleted: false,
  });

  const agenda = getCombinedCalendarAgenda({
    dateKey: '2026-12-10',
    events: [],
    tasks,
    recurringRules: [],
    transactions: [makeTx('tx1', 'Lunch, Bowl', 250)],
  });
  expect(agenda.length).toBe(2);

  const note: NoteItem = {
    id: 'n1',
    title: 'Tax checklist',
    content: 'Rent receipts',
    category: 'Finance',
    tags: ['tax'],
    isPinned: true,
    color: '#0F766E',
    createdAtUtc: NOW_ISO,
    updatedAtUtc: NOW_ISO,
    deletedAtUtc: null,
    syncStatus: 'local',
  };
  const results = runGlobalSearch({
    query: 'rent',
    transactions: [],
    tasks,
    habits: [habit],
    notes: [note],
    goals: [goal],
    events: [],
    categories: [],
  });
  expect(results.map(r => r.entity).sort()).toEqual(['note', 'task']);

  const prod = getProductivityAnalytics({
    tasks,
    habits: [habit],
    habitLogs: logs,
    goals: [goal],
    now,
  });
  expect(prod.highestHabitStreak).toBe(3);
});

test('backup export/validate/restore detects duplicates without overwriting and preserves groups', async () => {
  await initializeDatabase();
  const tx1 = makeTx('tx_keep', 'Metro Card', 300);
  await dbCollection.saveTransactions([tx1]);
  await dbCollection.saveGroupStore({
    groups: [
      {
        id: 'grp_trip',
        name: 'Goa Trip',
        description: 'Weekend',
        imageUri: null,
        currency: 'INR',
        members: [
          {
            id: 'mem_a',
            displayName: 'You',
            emailOrHandle: null,
            avatarColor: '#0D9488',
            isCurrentUser: true,
            joinedAtUtc: NOW_ISO,
          },
          {
            id: 'mem_b',
            displayName: 'B',
            emailOrHandle: null,
            avatarColor: '#2563EB',
            isCurrentUser: false,
            joinedAtUtc: NOW_ISO,
          },
        ],
        createdAtUtc: NOW_ISO,
        updatedAtUtc: NOW_ISO,
        deletedAtUtc: null,
        syncStatus: 'local',
      },
    ],
    groupExpenses: [
      {
        id: 'gexp_1',
        groupId: 'grp_trip',
        title: 'Dinner',
        totalAmount: 1000,
        paidByMemberId: 'mem_a',
        participants: ['mem_a', 'mem_b'],
        splitMethod: 'equal',
        shares: [
          { memberId: 'mem_a', amountOwed: 500, isSettled: true },
          { memberId: 'mem_b', amountOwed: 500, isSettled: false },
        ],
        occurredAtIso: NOW_ISO,
        categoryId: 'cat_exp_food',
        description: '',
        notes: '',
        location: '',
        tags: [],
        attachments: [],
        context: { whereMade: '', whyMade: '', whatPurchased: '' },
        createdAtUtc: NOW_ISO,
        updatedAtUtc: NOW_ISO,
        deletedAtUtc: null,
        syncStatus: 'local',
      },
    ],
    settlements: [],
  });
  const snap = await initializeDatabase();

  const json = buildFullBackupBundle(snap);
  expect(json).not.toContain('appLockPinHash');
  expect(json).toContain('Goa Trip');

  const csv = buildFinancialCsvExport({
    transactions: [makeTx('tx_csv', 'Tea, Bun', 50)],
    categories: snap.categories,
    paymentMethods: snap.paymentMethods,
  });
  expect(csv).toContain('"Tea, Bun"');

  const parsedIncoming = JSON.parse(json) as {
    transactions: Transaction[];
    groupStore?: { groups: Array<{ id: string }> };
  };
  parsedIncoming.transactions.push(makeTx('tx_new', 'Bookstore', 420));

  const validation = validateAndAnalyzeBackup(
    JSON.stringify(parsedIncoming),
    snap,
  );
  expect(validation.valid).toBe(true);
  if (validation.valid) {
    expect(validation.report.countsByTable.transactions.duplicates).toBe(1);
    expect(validation.report.countsByTable.transactions.fresh).toBe(1);
    expect(validation.report.countsByTable.groups.duplicates).toBe(1);

    const restored = await applyBackupRestore({
      bundle: validation.bundle,
      strategy: 'skip_duplicates',
    });
    expect(restored.importedCount).toBe(1);
    expect(restored.skippedCount).toBe(3);
    expect(restored.snapshot.groupStore.groups).toHaveLength(1);
    expect(restored.snapshot.groupStore.groupExpenses).toHaveLength(1);
  }
});

test('database transaction rolls back on write error and Trash restores/purges soft-deleted records', async () => {
  await initializeDatabase();
  const initialTx = makeTx('tx_safe', 'Safe Entry', 100);
  await dbCollection.saveTransactions([initialTx]);

  await expect(
    runInTransaction([TABLE_NAMES.transactions], async () => {
      await dbCollection.saveTransactions([
        initialTx,
        { ...initialTx, id: 'bad_tx', amount: -50 },
      ]);
    }),
  ).rejects.toThrow();

  const afterRollback = await dbCollection.getTransactions();
  expect(afterRollback).toHaveLength(1);

  await dbCollection.saveTransactions([
    { ...initialTx, deletedAtUtc: NOW_ISO },
  ]);
  const trashed = await listDeletedRecords();
  expect(trashed).toHaveLength(1);

  await restoreDeletedRecord('transaction', 'tx_safe');
  expect(await listDeletedRecords()).toHaveLength(0);

  await dbCollection.saveTransactions([
    { ...initialTx, deletedAtUtc: NOW_ISO },
  ]);
  await purgeDeletedRecord('transaction', 'tx_safe');
  expect(await dbCollection.getTransactions()).toHaveLength(0);
});

test('OTA manifest compatibility and SHA-256 PIN verification behave deterministically', async () => {
  expect(GITHUB_OTA_MANIFEST_URL).toContain(
    'releases/latest/download/ota-manifest.json',
  );
  expect(GITHUB_REPO_MANIFEST_URL).toContain('ota-releases/manifest.json');

  const manifest = validateOtaManifest({
    otaVersion: '1.2.2',
    nativeAppVersion: '1.2.2',
    nativeRuntimeVersion: '1',
    updateKind: 'ota',
    releasedAtUtc: NOW_ISO,
    bundleUrl:
      'https://github.com/VipulSharma143/Trackify/releases/download/v1.2.2/index.android.bundle',
    apkUrl:
      'https://github.com/VipulSharma143/Trackify/releases/download/v1.2.2/avora-v1.2.2.apk',
    sha256: 'abc123',
    releaseNotes: { newFeatures: ['Added Life Workspace'] },
  });
  expect(manifest).not.toBeNull();
  if (manifest) {
    // Compatible 1.2.1 APK with matching runtime version "1" can apply 1.2.2 OTA directly.
    expect(
      isManifestApplicable({
        manifest,
        nativeAppVersion: '1.2.1',
        nativeRuntimeVersion: '1',
        installedOtaVersion: null,
      }).applicable,
    ).toBe(true);

    // Mismatched native runtime rejects direct JS OTA bundle application.
    const incompatible = isManifestApplicable({
      manifest: { ...manifest, nativeRuntimeVersion: '2' },
      nativeAppVersion: '1.2.1',
      nativeRuntimeVersion: '1',
      installedOtaVersion: null,
    });
    expect(incompatible.applicable).toBe(false);
    expect(incompatible.reason).toContain('newer APK release');

    // Same or older version reports up to date.
    const alreadyCurrent = isManifestApplicable({
      manifest: { ...manifest, otaVersion: '1.2.1' },
      nativeAppVersion: '1.2.1',
      nativeRuntimeVersion: '1',
      installedOtaVersion: null,
    });
    expect(alreadyCurrent.applicable).toBe(false);
  }

  const parsedNotes = parseReleaseMarkdownNotes(
    '### Added\n- Fast GitHub OTA bundles\n### Bug Fixes\n- Fixed update detection',
  );
  expect(parsedNotes.newFeatures).toEqual(['Fast GitHub OTA bundles']);
  expect(parsedNotes.bugFixes).toEqual(['Fixed update detection']);

  const secret = await createPinHash('2580');
  expect(await verifyPinHash('2580', secret.salt, secret.hash)).toBe(true);
  expect(await verifyPinHash('0000', secret.salt, secret.hash)).toBe(false);
});

test('Android haptics never invoke Vibration.vibrate without VIBRATE permission', async () => {
  const originalOs = Platform.OS;
  Object.defineProperty(Platform, 'OS', {
    value: 'android',
    configurable: true,
  });
  const vibrateSpy = jest
    .spyOn(Vibration, 'vibrate')
    .mockImplementation(() => undefined);
  const checkSpy = jest
    .spyOn(PermissionsAndroid, 'check')
    .mockResolvedValue(false);

  try {
    __resetHapticsPermissionCacheForTest();
    triggerSelectionHaptic();
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(vibrateSpy).not.toHaveBeenCalled();

    __resetHapticsPermissionCacheForTest();
    checkSpy.mockResolvedValue(true);
    triggerSelectionHaptic();
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(vibrateSpy).toHaveBeenCalledWith(10);
  } finally {
    vibrateSpy.mockRestore();
    checkSpy.mockRestore();
    Object.defineProperty(Platform, 'OS', {
      value: originalOs,
      configurable: true,
    });
  }
});

test('Android OTA asset resolver redirects file:// bundles to APK drawable resource IDs', () => {
  const originalOs = Platform.OS;
  Object.defineProperty(Platform, 'OS', {
    value: 'android',
    configurable: true,
  });

  try {
    const drawableResult = {
      __packager_asset: true,
      width: 512,
      height: 512,
      uri: 'src_assets_images_logo',
      scale: 1,
    };

    // File-system OTA bundle (non-server): falls back to APK drawable resource identifier.
    expect(
      resolveAndroidOtaAsset({
        isLoadedFromFileSystem: () => true,
        isLoadedFromServer: () => false,
        resourceIdentifierWithoutScale: () => drawableResult,
      }),
    ).toEqual(drawableResult);

    // Metro dev server: leaves default server resolution untouched.
    expect(
      resolveAndroidOtaAsset({
        isLoadedFromFileSystem: () => true,
        isLoadedFromServer: () => true,
        resourceIdentifierWithoutScale: () => drawableResult,
      }),
    ).toBeNull();

    // APK assets:// bundle: leaves default resolution untouched.
    expect(
      resolveAndroidOtaAsset({
        isLoadedFromFileSystem: () => false,
        isLoadedFromServer: () => false,
        resourceIdentifierWithoutScale: () => drawableResult,
      }),
    ).toBeNull();
  } finally {
    Object.defineProperty(Platform, 'OS', {
      value: originalOs,
      configurable: true,
    });
  }
});

test('PKCE SHA-256 base64url challenge and single-user cloud merge behave deterministically', () => {
  const challenge = sha256Base64UrlSync('avora-pkce-verifier');
  expect(challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);

  const merged = mergeRecordArraysByIdAndTimestamp(
    [
      {
        id: 'rec_1',
        title: 'Local Older',
        updatedAtUtc: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 'rec_2',
        title: 'Local Newer',
        updatedAtUtc: '2026-12-05T10:00:00.000Z',
      },
    ],
    [
      {
        id: 'rec_1',
        title: 'Cloud Newer',
        updatedAtUtc: '2026-12-03T10:00:00.000Z',
      },
      {
        id: 'rec_2',
        title: 'Cloud Older',
        updatedAtUtc: '2026-12-02T10:00:00.000Z',
      },
      {
        id: 'rec_3',
        title: 'Cloud Only',
        updatedAtUtc: '2026-12-04T10:00:00.000Z',
      },
    ],
  );

  expect(merged.find(r => r.id === 'rec_1')?.title).toBe('Cloud Newer');
  expect(merged.find(r => r.id === 'rec_2')?.title).toBe('Local Newer');
  expect(merged.find(r => r.id === 'rec_3')?.title).toBe('Cloud Only');
});
