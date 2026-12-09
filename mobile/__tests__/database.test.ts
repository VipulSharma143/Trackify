import {
  CURRENT_SCHEMA_VERSION,
  dbCollection,
  exportDatabaseSnapshot,
  initializeDatabase,
  resetFinancialData,
} from '../src/storage/database';
import { storageDriver } from '../src/storage/storageDriver';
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

test('migrates v1 legacy USD default preference to INR on upgrade', async () => {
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

  const migrated = await initializeDatabase();
  expect(migrated.meta.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
  expect(migrated.preferences.currency).toBe('INR');
  expect(migrated.preferences.onboardingCompleted).toBe(true);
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
