import * as SQLite from 'expo-sqlite';

/**
 * Storage layer: the SQLite file described in documentation section 9.2.
 *
 * One database lives in the app's private directory. It holds two tables:
 *
 * - `documents`  one row per saved record (dates as ISO `YYYY-MM-DD` text,
 *                yes/no values as the integers 0 and 1).
 * - `settings`   values that belong to the app rather than to one document
 *                (notification preference, permission state, schema version,
 *                the local account).
 *
 * Everything here is synchronous so the data-access API can stay synchronous
 * for the screens, and every failure surfaces as a `StorageError` that leaves
 * the previous data untouched (documentation section 9.7).
 */

export class StorageError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'StorageError';
  }
}

const DATABASE_NAME = 'docusafe.db';

/** Bumped when the table layout changes so a future release can migrate. */
const SCHEMA_VERSION = '1';

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  reference TEXT UNIQUE,
  issue_date TEXT,
  expiry_date TEXT NOT NULL,
  image_path TEXT,
  notes TEXT,
  reminder_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_documents_expiry_date ON documents (expiry_date);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT
);
`;

/** Settings keys (documentation section 9.2). */
export const SETTING_NOTIFICATIONS_ENABLED = 'notifications_enabled';
export const SETTING_NOTIFICATION_PERMISSION = 'notification_permission';
export const SETTING_SIGNED_IN_EMAIL = 'signed_in_email';
export const SETTING_SIGNED_IN_NAME = 'signed_in_name';

let database: SQLite.SQLiteDatabase | null = null;

function migrate(db: SQLite.SQLiteDatabase): void {
  db.execSync(SCHEMA_SQL);

  // A database created by an older build keeps its original table layout,
  // because CREATE TABLE IF NOT EXISTS never alters an existing table. The
  // reminder toggle was added after those builds shipped, so the column is
  // appended here — otherwise every UPDATE that mentions it would fail with
  // "no such column: reminder_enabled".
  const columns = db.getAllSync<{ name: string }>(
    "SELECT name FROM pragma_table_info('documents')",
  );
  if (!columns.some((column) => column.name === 'reminder_enabled')) {
    db.runSync(
      'ALTER TABLE documents ADD COLUMN reminder_enabled INTEGER NOT NULL DEFAULT 1',
    );
  }

  const version = db.getFirstSync<{ value: string }>(
    "SELECT value FROM settings WHERE key = 'schema_version'",
  );
  if (!version) {
    db.runSync(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('schema_version', ?)",
      SCHEMA_VERSION,
    );
  }
}

/**
 * Opens the database on first use and runs the schema. A failure is reported
 * as a StorageError and no stored record is modified.
 */
export function getDatabase(): SQLite.SQLiteDatabase {
  if (database) return database;

  try {
    const db = SQLite.openDatabaseSync(DATABASE_NAME);
    migrate(db);
    database = db;
    return db;
  } catch (cause) {
    database = null;
    throw new StorageError('The DocuSafe database could not be opened.', { cause });
  }
}

export function getSetting(key: string): string | null {
  const row = getDatabase().getFirstSync<{ value: string | null }>(
    'SELECT value FROM settings WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

/** Writes a setting, or removes it when the value is null. */
export function setSetting(key: string, value: string | null): void {
  const db = getDatabase();
  if (value === null) {
    db.runSync('DELETE FROM settings WHERE key = ?', key);
    return;
  }
  db.runSync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
}

export function getBoolSetting(key: string, fallback: boolean): boolean {
  const value = getSetting(key);
  if (value === null) return fallback;
  return value === '1';
}

export function setBoolSetting(key: string, value: boolean): void {
  setSetting(key, value ? '1' : '0');
}
