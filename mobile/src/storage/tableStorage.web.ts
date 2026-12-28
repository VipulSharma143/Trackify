export type TableStorageStats = {
  totalBytes: number;
  tableCount: number;
  engine: string;
};

const IDB_NAME = 'trackify_local_db';
const IDB_VERSION = 1;
const IDB_STORE = 'tables';
const FALLBACK_PREFIX = 'trackify.table.';
const memoryMap = new Map<string, string>();

let idbPromise: Promise<IDBDatabase | null> | null = null;

function openIndexedDb(): Promise<IDBDatabase | null> {
  if (idbPromise) {
    return idbPromise;
  }
  idbPromise = new Promise(resolve => {
    try {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

function getLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Privacy mode fallback
  }
  return null;
}

/**
 * Web table storage driver using IndexedDB (`trackify_local_db`) with localStorage fallback.
 */
export const tableStorage = {
  async readTable(tableName: string): Promise<string | null> {
    const db = await openIndexedDb();
    if (db) {
      try {
        return await new Promise<string | null>((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).get(tableName);
          req.onsuccess = () =>
            resolve(typeof req.result === 'string' ? req.result : null);
          req.onerror = () => reject(req.error);
        });
      } catch {
        // Fallback below
      }
    }
    const ls = getLocalStorage();
    return ls
      ? ls.getItem(`${FALLBACK_PREFIX}${tableName}`)
      : memoryMap.get(tableName) ?? null;
  },

  async writeTable(tableName: string, jsonPayload: string): Promise<void> {
    const db = await openIndexedDb();
    if (db) {
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(jsonPayload, tableName);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        return;
      } catch {
        // Fallback below
      }
    }
    const ls = getLocalStorage();
    if (ls) {
      ls.setItem(`${FALLBACK_PREFIX}${tableName}`, jsonPayload);
    } else {
      memoryMap.set(tableName, jsonPayload);
    }
  },

  async removeTable(tableName: string): Promise<void> {
    const db = await openIndexedDb();
    if (db) {
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).delete(tableName);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        return;
      } catch {
        // Fallback below
      }
    }
    const ls = getLocalStorage();
    if (ls) {
      ls.removeItem(`${FALLBACK_PREFIX}${tableName}`);
    } else {
      memoryMap.delete(tableName);
    }
  },

  async getStats(): Promise<TableStorageStats> {
    const db = await openIndexedDb();
    if (db) {
      try {
        const result = await new Promise<TableStorageStats>(resolve => {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const store = tx.objectStore(IDB_STORE);
          const req = store.getAll();
          req.onsuccess = () => {
            const values = Array.isArray(req.result) ? req.result : [];
            const totalBytes = values.reduce(
              (acc, val) =>
                acc + (typeof val === 'string' ? val.length * 2 : 0),
              0,
            );
            resolve({
              totalBytes,
              tableCount: values.length,
              engine: 'IndexedDB',
            });
          };
          req.onerror = () =>
            resolve({ totalBytes: 0, tableCount: 0, engine: 'IndexedDB' });
        });
        return result;
      } catch {
        // Fallback below
      }
    }
    const ls = getLocalStorage();
    if (ls) {
      let totalBytes = 0;
      let count = 0;
      for (const k of Object.keys(ls)) {
        if (k.startsWith(FALLBACK_PREFIX)) {
          count += 1;
          totalBytes += (ls.getItem(k)?.length ?? 0) * 2;
        }
      }
      return { totalBytes, tableCount: count, engine: 'WebLocalStorage' };
    }
    return {
      totalBytes: 0,
      tableCount: memoryMap.size,
      engine: 'MemoryFallback',
    };
  },

  async createSafetyBackup(reason: string): Promise<boolean> {
    const ls = getLocalStorage();
    const db = await openIndexedDb();
    const tables: Record<string, string> = {};
    if (db) {
      try {
        await new Promise<void>(resolve => {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const store = tx.objectStore(IDB_STORE);
          const keysReq = store.getAllKeys();
          const valsReq = store.getAll();
          tx.oncomplete = () => {
            const keys = Array.isArray(keysReq.result) ? keysReq.result : [];
            const vals = Array.isArray(valsReq.result) ? valsReq.result : [];
            keys.forEach((k, idx) => {
              if (typeof k === 'string' && typeof vals[idx] === 'string') {
                tables[k] = vals[idx] as string;
              }
            });
            resolve();
          };
          tx.onerror = () => resolve();
        });
      } catch {
        // Fallback below
      }
    }
    const payload = JSON.stringify({
      reason,
      createdAtUtc: new Date().toISOString(),
      tables,
    });
    if (ls) {
      try {
        ls.setItem('trackify.db.safetySnapshot.v1', payload);
      } catch {
        // Quota full non-fatal
      }
    } else {
      memoryMap.set('__safetySnapshot', payload);
    }
    return true;
  },
};
