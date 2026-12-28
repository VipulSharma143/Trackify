import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

export type TableStorageStats = {
  totalBytes: number;
  tableCount: number;
  engine: string;
};

type NativeTrackifyDatabase = {
  readTable(tableName: string): Promise<string | null>;
  writeTable(tableName: string, jsonPayload: string): Promise<boolean>;
  removeTable(tableName: string): Promise<boolean>;
  createSafetyBackup?(reason: string): Promise<boolean>;
  getStorageStats(): Promise<{
    totalBytes: number;
    tableCount: number;
    engine: string;
  }>;
};

const nativeDb = NativeModules.TrackifyDatabase as
  | NativeTrackifyDatabase
  | undefined;

const FALLBACK_PREFIX = 'trackify.table.';

function hasNativeTableStore(): boolean {
  return (
    Platform.OS === 'android' &&
    Boolean(nativeDb) &&
    typeof nativeDb?.readTable === 'function' &&
    typeof nativeDb?.writeTable === 'function'
  );
}

/**
 * Transactional local table storage driver.
 * Uses Android atomic fsync file storage (`TrackifyDatabase`) when running on Android,
 * falling back cleanly to AsyncStorage in Jest/iOS environments.
 */
export const tableStorage = {
  async readTable(tableName: string): Promise<string | null> {
    if (hasNativeTableStore() && nativeDb) {
      return nativeDb.readTable(tableName);
    }
    return AsyncStorage.getItem(`${FALLBACK_PREFIX}${tableName}`);
  },

  async writeTable(tableName: string, jsonPayload: string): Promise<void> {
    if (hasNativeTableStore() && nativeDb) {
      await nativeDb.writeTable(tableName, jsonPayload);
      return;
    }
    await AsyncStorage.setItem(`${FALLBACK_PREFIX}${tableName}`, jsonPayload);
  },

  async removeTable(tableName: string): Promise<void> {
    if (hasNativeTableStore() && nativeDb) {
      await nativeDb.removeTable(tableName);
      return;
    }
    await AsyncStorage.removeItem(`${FALLBACK_PREFIX}${tableName}`);
  },

  async getStats(): Promise<TableStorageStats> {
    if (hasNativeTableStore() && nativeDb) {
      return nativeDb.getStorageStats();
    }
    const keys = await AsyncStorage.getAllKeys();
    const tableKeys = keys.filter(k => k.startsWith(FALLBACK_PREFIX));
    let totalBytes = 0;
    for (const key of tableKeys) {
      const value = await AsyncStorage.getItem(key);
      if (value) {
        totalBytes += value.length * 2;
      }
    }
    return {
      totalBytes,
      tableCount: tableKeys.length,
      engine: 'AsyncStorage',
    };
  },

  async createSafetyBackup(reason: string): Promise<boolean> {
    if (
      hasNativeTableStore() &&
      nativeDb &&
      typeof nativeDb.createSafetyBackup === 'function'
    ) {
      return nativeDb.createSafetyBackup(reason);
    }
    const keys = await AsyncStorage.getAllKeys();
    const tableKeys = keys.filter(k => k.startsWith(FALLBACK_PREFIX));
    const snapshot: Record<string, string> = {};
    for (const key of tableKeys) {
      const value = await AsyncStorage.getItem(key);
      if (value) {
        snapshot[key.slice(FALLBACK_PREFIX.length)] = value;
      }
    }
    await AsyncStorage.setItem(
      'trackify.db.safetySnapshot.v1',
      JSON.stringify({
        reason,
        createdAtUtc: new Date().toISOString(),
        tables: snapshot,
      }),
    );
    return true;
  },
};
