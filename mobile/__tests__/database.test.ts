import {
  CURRENT_SCHEMA_VERSION,
  dbCollection,
  exportDatabaseSnapshot,
  initializeDatabase,
  resetFinancialData,
  TABLE_NAMES,
} from '../src/storage/database';
import { storageDriver } from '../src/storage/storageDriver';
import { tableStorage } from '../src/storage/tableStorage';
import type { Transaction } from '../src/types/finance.types';

beforeEach(async () => {
  await storageDriver.clear();
});

test('initializeDatabase seeds system categories & payment methods with INR default and zero mock transactions', async () => {
  const db = await initializeDatabase();
  expect(db.meta.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  expect(db.preferences.currency).toBe('INR');
  expect(db.categories.length).toBeGreaterThanOrEqual(10);
  expect(db.paymentMethods.length).toBeGreaterThanOrEqual(4);
  expect(db.transactions).toEqual([]);
  expect(db.budgets).toEqual([]);
  expect(db.preferences.onboardingCompleted).toBe(false);
});

test('migrates v1 legacy USD default preference to INR on upgrade without wiping records', async () => {
  await storageDriver.setItem(
    'trackify.db.meta.v1',
    JSON.stringify({
      schemaVersion: 1,
      initializedAtUtc: '2026-01-01T00:00:00.000Z',
      lastMigratedAtUtc: '2026-01-01T00:00:00.000Z',
    }),
  );
  await storageDriver.setItem(
    'trackify.db.preferences.v1',
    JSON.stringify({
      currency: 'USD',
      onboardingCompleted: true,
      schemaVersion: 1,
    }),
  );
  await storageDriver.setItem(
    'trackify.db.transactions.v1',
    JSON.stringify([
      {
        id: 'legacy_tx_1',
        type: 'expense',
        title: 'Legacy Grocery',
        amount: 250,
        categoryId: 'cat_exp_food',
        paymentMethodId: 'pm_upi',
        occurredAtIso: '2026-01-02T10:00:00.000Z',
        notes: '',
        merchant: 'Mart',
        tags: [],
        recurringRuleId: null,
        createdAtUtc: '2026-01-02T10:00:00.000Z',
        updatedAtUtc: '2026-01-02T10:00:00.000Z',
        deletedAtUtc: null,
        syncStatus: 'local',
      },
    ]),
  );

  const migrated = await initializeDatabase();
  expect(migrated.meta.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  expect(migrated.preferences.currency).toBe('INR');
  expect(migrated.preferences.onboardingCompleted).toBe(true);
  expect(migrated.transactions).toHaveLength(1);
  expect(migrated.transactions[0].title).toBe('Legacy Grocery');
});

test('recovers existing tableStorage records and groups safely even if meta key is lost on update', async () => {
  const existingTx: Transaction = {
    id: 'tx_recover_1',
    type: 'expense',
    title: 'Train Ticket',
    amount: 420,
    categoryId: 'cat_exp_transport',
    paymentMethodId: 'pm_upi',
    occurredAtIso: '2026-12-10T10:00:00.000Z',
    notes: '',
    merchant: 'IRCTC',
    tags: [],
    recurringRuleId: null,
    createdAtUtc: '2026-12-10T10:00:00.000Z',
    updatedAtUtc: '2026-12-10T10:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  };
  await tableStorage.writeTable(
    TABLE_NAMES.transactions,
    JSON.stringify([existingTx]),
  );
  await tableStorage.writeTable(
    TABLE_NAMES.groups,
    JSON.stringify({
      groups: [
        {
          id: 'grp_recover',
          name: 'Trip',
          description: '',
          imageUri: null,
          currency: 'INR',
          members: [],
          createdAtUtc: '2026-12-10T10:00:00.000Z',
          updatedAtUtc: '2026-12-10T10:00:00.000Z',
          deletedAtUtc: null,
          syncStatus: 'local',
        },
      ],
      groupExpenses: [],
      settlements: [],
    }),
  );

  // Meta key is completely absent (simulating AsyncStorage meta reset across APK upgrade)
  const recovered = await initializeDatabase();
  expect(recovered.meta.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  expect(recovered.transactions).toHaveLength(1);
  expect(recovered.transactions[0].title).toBe('Train Ticket');
  expect(recovered.groupStore.groups).toHaveLength(1);
  expect(recovered.groupStore.groups[0].name).toBe('Trip');
});

test('persists transactions across re-initialization and clears on reset', async () => {
  await initializeDatabase();
  const sampleTx: Transaction = {
    id: 'tx_1',
    type: 'expense',
    title: 'Coffee',
    amount: 4.75,
    categoryId: 'cat_exp_food',
    paymentMethodId: 'pm_upi',
    occurredAtIso: '2026-12-09T10:00:00.000Z',
    notes: 'Morning espresso',
    merchant: 'Blue Bottle',
    tags: ['coffee'],
    recurringRuleId: null,
    createdAtUtc: '2026-12-09T10:00:00.000Z',
    updatedAtUtc: '2026-12-09T10:00:00.000Z',
    deletedAtUtc: null,
    syncStatus: 'local',
  };
  await dbCollection.saveTransactions([sampleTx]);

  const reloaded = await initializeDatabase();
  expect(reloaded.transactions).toHaveLength(1);
  expect(reloaded.transactions[0].title).toBe('Coffee');

  const snapshotJson = await exportDatabaseSnapshot();
  expect(snapshotJson).toContain('Blue Bottle');

  await resetFinancialData(false);
  const afterReset = await initializeDatabase();
  expect(afterReset.transactions).toHaveLength(0);
});
