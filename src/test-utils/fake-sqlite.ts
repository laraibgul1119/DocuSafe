import { DatabaseSync } from 'node:sqlite';

/**
 * Test double for `expo-sqlite` used by the Jest suite.
 *
 * Instead of pretending, it runs the backend's real SQL through Node's
 * built-in `node:sqlite` engine, so the schema (documentation 9.2), the
 * UNIQUE reference constraint, the expiry-date ordering and the launch
 * cleanup are all exercised for real.
 *
 * State lives on `globalThis` so that a `jest.resetModules()` — which
 * simulates an app relaunch — keeps the same database and files, exactly
 * like a device would.
 */

type FakeDatabase = {
  execSync(source: string): void;
  runSync(source: string, ...params: unknown[]): void;
  getFirstSync<T>(source: string, ...params: unknown[]): T | null;
  getAllSync<T>(source: string, ...params: unknown[]): T[];
  withTransactionSync(task: () => void): void;
};

type SqliteState = {
  databases: Map<string, DatabaseSync>;
  failNextOpen: boolean;
};

const SQLITE_KEY = '__docusafe_fake_sqlite__';
const FILE_SYSTEM_KEY = '__docusafe_fake_file_system__';

export type FakeFileSystemState = {
  files: Map<string, Uint8Array>;
  dirs: Set<string>;
};

function sqliteState(): SqliteState {
  const scope = globalThis as Record<string, unknown>;
  const existing = scope[SQLITE_KEY] as SqliteState | undefined;
  if (existing) return existing;
  const fresh: SqliteState = { databases: new Map(), failNextOpen: false };
  scope[SQLITE_KEY] = fresh;
  return fresh;
}

export function fakeFileSystemState(): FakeFileSystemState {
  const scope = globalThis as Record<string, unknown>;
  const existing = scope[FILE_SYSTEM_KEY] as FakeFileSystemState | undefined;
  if (existing) return existing;
  const fresh: FakeFileSystemState = { files: new Map(), dirs: new Set() };
  scope[FILE_SYSTEM_KEY] = fresh;
  return fresh;
}

function wrap(db: DatabaseSync): FakeDatabase {
  return {
    execSync(source: string): void {
      db.exec(source);
    },
    runSync(source: string, ...params: unknown[]): void {
      db.prepare(source).run(...(params as never[]));
    },
    getFirstSync<T>(source: string, ...params: unknown[]): T | null {
      const row = db.prepare(source).get(...(params as never[])) as T | undefined;
      return row ?? null;
    },
    getAllSync<T>(source: string, ...params: unknown[]): T[] {
      return db.prepare(source).all(...(params as never[])) as T[];
    },
    withTransactionSync(task: () => void): void {
      db.exec('BEGIN');
      try {
        task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

/** The module shape Jest substitutes for `expo-sqlite`. */
export function createExpoSqliteMock(): { openDatabaseSync(name: string): FakeDatabase } {
  return {
    openDatabaseSync(name: string): FakeDatabase {
      const state = sqliteState();
      if (state.failNextOpen) {
        state.failNextOpen = false;
        throw new Error('simulated database open failure');
      }
      const existing = state.databases.get(name);
      if (existing) return wrap(existing);
      const db = new DatabaseSync(':memory:');
      state.databases.set(name, db);
      return wrap(db);
    },
  };
}

/** Makes the next openDatabaseSync() call throw, for StorageError tests. */
export function failNextOpenDatabase(): void {
  sqliteState().failNextOpen = true;
}

/**
 * Empties every open database (tables keep their schema) and deletes all
 * fake files — a clean vault for the next test without closing handles the
 * already-loaded `database.ts` module still holds.
 */
export function clearFakeStorage(): void {
  const scope = globalThis as Record<string, unknown>;
  const dbState = scope[SQLITE_KEY] as SqliteState | undefined;
  if (dbState) {
    for (const db of dbState.databases.values()) {
      db.exec('DELETE FROM documents');
      db.exec('DELETE FROM settings');
    }
    dbState.failNextOpen = false;
  }
  const fsState = scope[FILE_SYSTEM_KEY] as FakeFileSystemState | undefined;
  if (fsState) {
    fsState.files.clear();
    fsState.dirs.clear();
  }
}

/** Wipes database and file state — call between tests for a clean vault. */
export function resetFakeBackends(): void {
  const scope = globalThis as Record<string, unknown>;
  const dbState = scope[SQLITE_KEY] as SqliteState | undefined;
  if (dbState) {
    for (const db of dbState.databases.values()) db.close();
    dbState.databases.clear();
    dbState.failNextOpen = false;
  }
  const fsState = scope[FILE_SYSTEM_KEY] as FakeFileSystemState | undefined;
  if (fsState) {
    fsState.files.clear();
    fsState.dirs.clear();
  }
}
