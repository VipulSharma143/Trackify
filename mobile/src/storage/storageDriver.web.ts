export interface StorageDriver {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
  clear(): Promise<void>;
}

const memoryFallback = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted browser privacy mode; fall back to in-memory map for session.
  }
  return null;
}

/**
 * Browser persistent storage driver backed by localStorage with safe fallback.
 */
export const storageDriver: StorageDriver = {
  async getItem(key: string): Promise<string | null> {
    const ls = getWebStorage();
    if (!ls) {
      return memoryFallback.get(key) ?? null;
    }
    return ls.getItem(key);
  },

  async setItem(key: string, value: string): Promise<void> {
    const ls = getWebStorage();
    if (!ls) {
      memoryFallback.set(key, value);
      return;
    }
    ls.setItem(key, value);
  },

  async removeItem(key: string): Promise<void> {
    const ls = getWebStorage();
    if (!ls) {
      memoryFallback.delete(key);
      return;
    }
    ls.removeItem(key);
  },

  async getAllKeys(): Promise<readonly string[]> {
    const ls = getWebStorage();
    if (!ls) {
      return Array.from(memoryFallback.keys());
    }
    return Object.keys(ls);
  },

  async clear(): Promise<void> {
    const ls = getWebStorage();
    if (!ls) {
      memoryFallback.clear();
      return;
    }
    ls.clear();
  },
};
