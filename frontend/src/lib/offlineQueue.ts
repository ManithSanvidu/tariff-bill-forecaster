import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export interface QueuedRequest {
  id?: number;
  url: string;
  method: string;
  body: string;
  createdAt: number;
}

interface TariffOfflineDB extends DBSchema {
  "offline-queue": {
    key: number;
    value: QueuedRequest;
  };
}

const DB_NAME = "tariffiq-offline-db";
const STORE_NAME = "offline-queue";

async function getDb(): Promise<IDBPDatabase<TariffOfflineDB>> {
  return openDB<TariffOfflineDB>(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: "id",
          autoIncrement: true,
        });
      }
    },
  });
}

export async function enqueueOfflineRequest(
  url: string,
  method: string,
  payload: unknown
): Promise<number> {
  const db = await getDb();
  return db.add(STORE_NAME, {
    url,
    method,
    body: JSON.stringify(payload),
    createdAt: Date.now(),
  });
}

export async function getPendingQueueCount(): Promise<number> {
  const db = await getDb();
  return db.count(STORE_NAME);
}

export async function flushOfflineQueue(): Promise<{
  synced: number;
  failed: number;
}> {
  const db = await getDb();
  const items = await db.getAll(STORE_NAME);
  let synced = 0;
  let failed = 0;

  for (const item of items) {
    if (item.id === undefined) continue;
    try {
      const res = await fetch(item.url, {
        method: item.method,
        headers: { "Content-Type": "application/json" },
        body: item.body,
      });
      if (res.ok) {
        await db.delete(STORE_NAME, item.id);
        synced += 1;
      } else {
        failed += 1;
      }
    } catch {
      failed += 1;
    }
  }

  return { synced, failed };
}
