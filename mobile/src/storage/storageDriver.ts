import AsyncStorage from '@react-native-async-storage/async-storage';

export interface StorageDriver {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
  clear(): Promise<void>;
}

/**
 * Native (Android & iOS) persistent storage driver backed by AsyncStorage.
 * Web uses storageDriver.web.ts; Jest mocks AsyncStorage via jest.setup.js.
 */
export const storageDriver: StorageDriver = {
  getItem: key => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: key => AsyncStorage.removeItem(key),
  getAllKeys: () => AsyncStorage.getAllKeys(),
  clear: () => AsyncStorage.clear(),
};
