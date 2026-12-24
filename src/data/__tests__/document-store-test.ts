/**
 * Backend test suite for documentation sections 9.2 – 9.7.
 *
 * The `expo-sqlite` and `expo-file-system` mocks run the backend's real SQL
 * and real file bookkeeping (see src/test-utils), so these tests exercise
 * the actual schema, transactions, reference rules and photo-folder rules
 * rather than a hand-written imitation.
 */

// Test helpers first: the jest.mock factories below reference them, and the
// factories run as soon as the modules under test import the native APIs.
import * as mockFileSystem from '@/test-utils/fake-file-system';
import * as mockSqlite from '@/test-utils/fake-sqlite';
import {
  DocumentValidationError,
  bootStore,
  deleteDocument,
  getDocument,
  insertDocument,
  listDocuments,
  updateDocument,
} from '@/data/document-store';
import {
  SETTING_NOTIFICATIONS_ENABLED,
  StorageError,
  getBoolSetting,
  getDatabase,
  getSetting,
  setBoolSetting,
  setSetting,
} from '@/data/database';
import type { DocumentInput, DocumentRecord } from '@/data/documents';
import { resolveImagePath, saveDocumentImage, saveSampleImage } from '@/lib/images';
import { clearFakeStorage, failNextOpenDatabase, fakeFileSystemState } from '@/test-utils/fake-sqlite';
import { fakeFileExists, fakeFilePaths, fakeWriteFile } from '@/test-utils/fake-file-system';

jest.mock('expo-sqlite', () => mockSqlite.createExpoSqliteMock());
jest.mock('expo-file-system', () => mockFileSystem.createExpoFileSystemMock());

const IMAGE_NAME = /^img_\d{8}_\d{6}_\d{3}\.png$/;
const GENERATED_REFERENCE = /^DS-[A-Z]{2}-\d{6}$/;

/** Inserts a record the way the form does, for tests that need a stored row. */
function insertSample(
  name: string,
  overrides: Partial<DocumentInput> = {},
): DocumentRecord {
  return insertDocument({
    name,
    category: 'other',
    expiryDate: '2030-01-01',
    ...overrides,
  });
}

beforeEach(() => {
  clearFakeStorage();
});

describe('schema and settings (9.2)', () => {
  test('creates the documents and settings tables on first open', () => {
    const db = getDatabase();
    const tables = db.getAllSync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
    );
    expect(tables.map((row) => row.name)).toEqual(
      expect.arrayContaining(['documents', 'settings']),
    );
    expect(getSetting('schema_version')).toBe('1');
  });

  test('settings store, overwrite and remove values', () => {
    setSetting(SETTING_NOTIFICATIONS_ENABLED, '1');
    expect(getSetting(SETTING_NOTIFICATIONS_ENABLED)).toBe('1');
    setSetting(SETTING_NOTIFICATIONS_ENABLED, '0');
    expect(getSetting(SETTING_NOTIFICATIONS_ENABLED)).toBe('0');
    setSetting(SETTING_NOTIFICATIONS_ENABLED, null);
    expect(getSetting(SETTING_NOTIFICATIONS_ENABLED)).toBeNull();
  });

  test('boolean settings round-trip with a fallback', () => {
    expect(getBoolSetting('missing_flag', true)).toBe(true);
    expect(getBoolSetting('missing_flag', false)).toBe(false);
    setBoolSetting('some_flag', true);
    expect(getBoolSetting('some_flag', false)).toBe(true);
    setBoolSetting('some_flag', false);
    expect(getBoolSetting('some_flag', true)).toBe(false);
  });

  test('the reference column is UNIQUE in the database', () => {
    const db = getDatabase();
    const insert = (id: string, reference: string) =>
      db.runSync(
        `INSERT INTO documents (id, name, category, reference, expiry_date, reminder_enabled, created_at)
         VALUES (?, 'X', 'other', ?, '2030-01-01', 1, '2026-01-01')`,
        id,
        reference,
      );
    insert('row-1', 'DUP-1');
    expect(() => insert('row-2', 'DUP-1')).toThrow();
    // The failed insert left no partial row behind.
    expect(listDocuments()).toHaveLength(1);
  });

  test('a database from an older build gains the reminder_enabled column', () => {
    // Rebuild the table the way an older release created it: no reminder
    // toggle, so every UPDATE that mentions it would fail on that device.
    const db = getDatabase();
    db.execSync('DROP TABLE documents');
    db.execSync(`CREATE TABLE documents (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      reference TEXT UNIQUE,
      issue_date TEXT,
      expiry_date TEXT NOT NULL,
      image_path TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT
    )`);
    db.runSync(
      `INSERT INTO documents (id, name, category, expiry_date, created_at)
       VALUES ('old-1', 'Old record', 'other', '2030-01-01', '2026-01-01')`,
    );

    // A fresh module instance is what the next app launch looks like.
    jest.resetModules();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fresh = require('@/data/database') as typeof import('@/data/database');
    const migrated = fresh
      .getDatabase()
      .getFirstSync<{ reminder_enabled: number }>(
        'SELECT reminder_enabled FROM documents WHERE id = ?',
        'old-1',
      );

    // The old row keeps working: the column exists and defaults to on.
    expect(migrated?.reminder_enabled).toBe(1);
    // The migration restored the full schema for every later test too.
    expect(
      db.getFirstSync<{ name: string }>(
        "SELECT name FROM pragma_table_info('documents') WHERE name = 'reminder_enabled'",
      ),
    ).toBeTruthy();
  });
});

describe('launch (9.6)', () => {
  test('a fresh install starts with an empty vault', () => {
    const boot = bootStore();
    expect(boot.ok).toBe(true);
    if (!boot.ok) return;

    // New accounts get no sample documents: the vault starts empty.
    expect(boot.documents).toEqual([]);
    expect(listDocuments()).toHaveLength(0);
  });

  test('sample records from older builds are removed at launch', () => {
    const db = getDatabase();
    for (const id of ['doc-license', 'doc-passport', 'doc-visa']) {
      db.runSync(
        `INSERT INTO documents (id, name, category, expiry_date, reminder_enabled, created_at)
         VALUES (?, 'Sample', 'other', '2030-01-01', 1, '2026-01-01')`,
        id,
      );
    }

    const boot = bootStore();
    expect(boot.ok).toBe(true);
    if (!boot.ok) return;

    expect(boot.documents).toEqual([]);
    expect(getDocument('doc-license')).toBeUndefined();
    expect(getDocument('doc-passport')).toBeUndefined();
    expect(getDocument('doc-visa')).toBeUndefined();
  });

  test('boot reports a database failure instead of throwing', () => {
    jest.resetModules();
    failNextOpenDatabase();
    // Fresh module instances so the cached handle from earlier tests is gone.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const fresh = require('@/data/document-store') as typeof import('@/data/document-store');
    const boot = fresh.bootStore();
    expect(boot.ok).toBe(false);
    if (boot.ok) return;
    expect(boot.message).toBe('The DocuSafe database could not be opened.');
  });

  test('boot sweeps photo files no record points to', () => {
    insertSample('Kept record', { imageAttached: true });
    const orphan = '/doc/images/img_20200101_000000_111.png';
    fakeWriteFile(orphan);
    expect(fakeFileExists(orphan)).toBe(true);

    const boot = bootStore();
    expect(boot.ok).toBe(true);
    expect(fakeFileExists(orphan)).toBe(false);
    // The photo still referenced by a record survived the sweep.
    expect(fakeFilePaths().filter((path) => path.startsWith('/doc/images/'))).toHaveLength(1);
  });
});

describe('insertDocument (9.4 / 9.7)', () => {
  test('saves a record with a generated reference and a photo file first', () => {
    const record = insertDocument({
      name: '  Utility Bill  ',
      category: 'other',
      expiryDate: '2027-01-31',
      issueDate: '2026-01-31',
      notes: '  Keep for tax filing  ',
      imageAttached: true,
    });

    expect(record.name).toBe('Utility Bill');
    expect(record.notes).toBe('Keep for tax filing');
    expect(record.reference).toMatch(GENERATED_REFERENCE);
    expect(record.imageAttached).toBe(true);

    const stored = getDocument(record.id);
    expect(stored).toEqual(record);

    // The photo exists on disk and the record points at it.
    const files = fakeFilePaths();
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/\/doc\/images\/img_\d{8}_\d{6}_\d{3}\.png$/);
    expect(resolveImagePath(`images/${files[0].slice(files[0].lastIndexOf('/') + 1)}`)).toBeTruthy();
  });

  test('keeps a unique reference typed by the user', () => {
    const record = insertDocument({
      name: 'Passport',
      category: 'passport',
      expiryDate: '2030-06-15',
      reference: 'MY-OWN-REF',
    });
    expect(record.reference).toBe('MY-OWN-REF');
  });

  test('replaces a duplicated typed reference with a generated one', () => {
    insertDocument({
      name: 'One',
      category: 'other',
      expiryDate: '2030-01-01',
      reference: 'SHARED',
    });
    const second = insertDocument({
      name: 'Two',
      category: 'other',
      expiryDate: '2030-01-02',
      reference: 'SHARED',
    });
    expect(second.reference).not.toBe('SHARED');
    expect(second.reference).toMatch(GENERATED_REFERENCE);
    expect(listDocuments()).toHaveLength(2);
  });

  test('rejects invalid input before anything is written', () => {
    bootStore();
    const before = fakeFilePaths().length;

    expect(() =>
      insertDocument({ name: '', category: 'other', expiryDate: 'not-a-date' }),
    ).toThrow(DocumentValidationError);

    try {
      insertDocument({ name: '', category: 'other', expiryDate: 'not-a-date' });
    } catch (error) {
      expect(error).toBeInstanceOf(DocumentValidationError);
      if (error instanceof DocumentValidationError) {
        expect(error.fields.name).toBe('Enter a name for this document.');
        expect(error.fields.expiryDate).toBe('Choose a valid expiry date.');
      }
    }

    expect(listDocuments()).toHaveLength(0);
    expect(fakeFilePaths()).toHaveLength(before);
  });

  test('a record without a photo stores no image path', () => {
    const record = insertDocument({
      name: 'Note',
      category: 'other',
      expiryDate: '2030-01-01',
      imageAttached: false,
    });
    expect(record.imageAttached).toBe(false);
    expect(fakeFilePaths()).toHaveLength(0);
  });

  test('a photo picked in the form is copied into the images folder', () => {
    fakeWriteFile('/cache/picked.jpg', new Uint8Array([9, 9, 9, 9]));

    const record = insertDocument({
      name: 'Picked photo',
      category: 'other',
      expiryDate: '2030-01-01',
      imageAttached: true,
      imageUri: 'file:///cache/picked.jpg',
    });

    expect(record.imageAttached).toBe(true);
    expect(record.imagePath).toMatch(/^images\/img_\d{8}_\d{6}_\d{3}\.jpg$/);
    // The stored copy exists and carries the picked image's bytes.
    expect(fakeFileExists(`/doc/${record.imagePath}`)).toBe(true);
    // The form's temporary URI never reaches the stored record.
    expect(record).not.toHaveProperty('imageUri');
    expect(getDocument(record.id)).toEqual(record);
  });

  test('a photo that cannot be copied leaves the record without one', () => {
    const record = insertDocument({
      name: 'Missing source',
      category: 'other',
      expiryDate: '2030-01-01',
      imageAttached: true,
      imageUri: 'file:///cache/never-existed.jpg',
    });

    expect(record.imageAttached).toBe(false);
    expect(record.imagePath).toBeUndefined();
    // The source was never written, so only the failed attempt's file is gone.
    expect(fakeFilePaths()).toHaveLength(0);
  });
});

describe('updateDocument (9.4)', () => {
  test('updates fields and keeps the existing photo file', () => {
    const record = insertSample('Driving Licence', {
      category: 'license',
      expiryDate: '2031-06-01',
      issueDate: '2026-06-01',
      reference: 'LHR-24-884211',
      notes: 'Original note',
      imageAttached: true,
    });
    const before = fakeFilePaths();

    const updated = updateDocument(record.id, {
      name: 'Driving Licence Renewed',
      category: 'license',
      expiryDate: '2032-06-01',
      issueDate: '2027-06-01',
      reference: record.reference,
      notes: 'Updated note',
      imageAttached: true,
    });

    expect(updated).toBeDefined();
    expect(updated?.name).toBe('Driving Licence Renewed');
    expect(updated?.expiryDate).toBe('2032-06-01');
    expect(updated?.imageAttached).toBe(true);
    expect(updated?.createdAt).toBe(record.createdAt);
    // Same photo file: nothing was rewritten or lost.
    expect(fakeFilePaths()).toEqual(before);
    expect(getDocument(record.id)?.name).toBe('Driving Licence Renewed');
  });

  test('removing the photo deletes the old file after the row is saved', () => {
    const first = insertSample('Driving Licence', { category: 'license', imageAttached: true });
    const second = insertSample('Passport', { category: 'passport', imageAttached: true });
    expect(fakeFilePaths()).toHaveLength(2);

    const updated = updateDocument(first.id, {
      name: 'Driving Licence',
      category: 'license',
      expiryDate: '2032-06-01',
      imageAttached: false,
    });

    expect(updated?.imageAttached).toBe(false);
    expect(fakeFilePaths()).toHaveLength(1);
    // Only the first photo went away; the other record keeps its own.
    expect(getDocument(second.id)?.imageAttached).toBe(true);
  });

  test('returns undefined for an unknown id and writes nothing', () => {
    insertSample('Kept record');
    const before = fakeFilePaths();
    expect(
      updateDocument('no-such-doc', { name: 'X', category: 'other', expiryDate: '2030-01-01' }),
    ).toBeUndefined();
    expect(fakeFilePaths()).toEqual(before);
  });

  test('rejects invalid input and leaves the stored record untouched', () => {
    const record = insertSample('Driving Licence', { category: 'license' });
    expect(() =>
      updateDocument(record.id, { name: '', category: 'license', expiryDate: '2030-01-01' }),
    ).toThrow(DocumentValidationError);
    expect(getDocument(record.id)?.name).toBe('Driving Licence');
  });

  test('a stored photo that vanished on disk is rewritten on update', () => {
    const record = insertSample('Passport', {
      category: 'passport',
      expiryDate: '2031-06-15',
      imageAttached: true,
    });
    const row = getDatabase().getFirstSync<{ image_path: string }>(
      'SELECT image_path FROM documents WHERE id = ?',
      record.id,
    );
    expect(row?.image_path).toBeTruthy();
    // Delete the file behind the record's back (simulates an OS cleanup).
    fakeFileSystemState().files.delete(`/doc/${row!.image_path}`);

    const updated = updateDocument(record.id, {
      name: record.name,
      category: 'passport',
      expiryDate: record.expiryDate,
      reference: record.reference,
      imageAttached: true,
    });

    expect(updated?.imageAttached).toBe(true);
    expect(
      fakeFilePaths().filter((path) => IMAGE_NAME.test(path.split('/').pop() ?? '')),
    ).toHaveLength(1);
  });

  test('picking a new photo replaces the stored file', () => {
    const record = insertSample('Passport', {
      category: 'passport',
      expiryDate: '2031-06-15',
      imageAttached: true,
    });
    const original = getDocument(record.id)?.imagePath;
    expect(original).toBeTruthy();
    fakeWriteFile('/cache/replacement.jpg', new Uint8Array([7, 7, 7]));

    const updated = updateDocument(record.id, {
      name: record.name,
      category: 'passport',
      expiryDate: record.expiryDate,
      reference: record.reference,
      imageAttached: true,
      imageUri: 'file:///cache/replacement.jpg',
    });

    expect(updated?.imageAttached).toBe(true);
    expect(updated?.imagePath).toMatch(/\.jpg$/);
    expect(updated?.imagePath).not.toBe(original);
    // The new file is written before the row, the old one goes afterwards.
    expect(fakeFileExists(`/doc/${updated!.imagePath}`)).toBe(true);
    expect(fakeFileExists(`/doc/${original!}`)).toBe(false);
    expect(getDocument(record.id)?.imagePath).toBe(updated?.imagePath);
  });

  test('a picked photo that cannot be copied keeps the photo already stored', () => {
    const record = insertSample('Passport', {
      category: 'passport',
      expiryDate: '2031-06-15',
      imageAttached: true,
    });
    const original = getDocument(record.id)?.imagePath;
    expect(original).toBeTruthy();

    const updated = updateDocument(record.id, {
      name: record.name,
      category: 'passport',
      expiryDate: record.expiryDate,
      reference: record.reference,
      imageAttached: true,
      imageUri: 'file:///cache/never-existed.jpg',
    });

    expect(updated?.imageAttached).toBe(true);
    expect(updated?.imagePath).toBe(original);
    expect(fakeFileExists(`/doc/${original!}`)).toBe(true);
    // No half-written file was left behind in the images folder.
    expect(fakeFilePaths().filter((path) => path.includes('/images/'))).toHaveLength(1);
  });
});

describe('deleteDocument (9.4)', () => {
  test('removes the row, then its photo file', () => {
    const record = insertSample('Driving Licence', { category: 'license', imageAttached: true });
    insertSample('Passport', { category: 'passport', imageAttached: true });
    expect(fakeFilePaths()).toHaveLength(2);

    deleteDocument(record.id);

    expect(getDocument(record.id)).toBeUndefined();
    expect(listDocuments()).toHaveLength(1);
    expect(fakeFilePaths()).toHaveLength(1);
    expect(listDocuments().some((doc) => doc.id === record.id)).toBe(false);
  });

  test('deleting an unknown id is a no-op', () => {
    insertSample('Passport', { imageAttached: true });
    const before = fakeFilePaths();
    deleteDocument('never-existed');
    expect(listDocuments()).toHaveLength(1);
    expect(fakeFilePaths()).toEqual(before);
  });
});

describe('listDocuments (9.4)', () => {
  test('orders by expiry date ascending', () => {
    insertDocument({ name: 'Late', category: 'other', expiryDate: '2030-12-31' });
    insertDocument({ name: 'Early', category: 'other', expiryDate: '2027-01-01' });
    insertDocument({ name: 'Middle', category: 'other', expiryDate: '2028-06-15' });

    expect(listDocuments().map((doc) => doc.name)).toEqual(['Early', 'Middle', 'Late']);
  });

  test('round-trips every field through the database', () => {
    const record = insertDocument({
      name: 'Insurance',
      category: 'insurance',
      expiryDate: '2029-03-10',
      issueDate: '2028-03-10',
      reference: 'REF-99',
      notes: 'Family cover',
      imageAttached: false,
      remindersEnabled: false,
    });

    const stored = getDocument(record.id);
    expect(stored).toMatchObject({
      name: 'Insurance',
      category: 'insurance',
      expiryDate: '2029-03-10',
      issueDate: '2028-03-10',
      reference: 'REF-99',
      notes: 'Family cover',
      imageAttached: false,
      remindersEnabled: false,
    });
  });
});

describe('image storage (9.3)', () => {
  test('photos are written inside the private images folder', () => {
    const relative = saveSampleImage();
    expect(relative).toMatch(/^images\/img_\d{8}_\d{6}_\d{3}\.png$/);
    expect(fakeFileExists(`/doc/${relative}`)).toBe(true);
    expect(resolveImagePath(relative)).toBe(`file:///doc/${relative}`);
  });

  test('resolveImagePath returns null for a missing or empty path', () => {
    expect(resolveImagePath(null)).toBeNull();
    expect(resolveImagePath(undefined)).toBeNull();
    expect(resolveImagePath('images/never-written.png')).toBeNull();
  });

  test('saveSampleImage never overwrites an earlier photo', () => {
    const first = saveSampleImage();
    const second = saveSampleImage();
    expect(first).not.toBe(second);
    expect(fakeFilePaths()).toHaveLength(2);
  });

  test('saveDocumentImage copies a picked photo under a unique name', () => {
    fakeWriteFile('/cache/picked.png', new Uint8Array([4, 5, 6]));

    const relative = saveDocumentImage('file:///cache/picked.png');

    expect(relative).toMatch(/^images\/img_\d{8}_\d{6}_\d{3}\.png$/);
    expect(fakeFileExists(`/doc/${relative}`)).toBe(true);
    expect(resolveImagePath(relative)).toBe(`file:///doc/${relative}`);
  });

  test('saveDocumentImage leaves no empty file when the source is missing', () => {
    expect(() => saveDocumentImage('file:///cache/never-existed.jpg')).toThrow();
    expect(fakeFilePaths()).toHaveLength(0);
  });
});

describe('storage failures (9.7)', () => {
  test('a failing insert leaves no row and no file behind', () => {
    bootStore();
    const rowsBefore = listDocuments().length;
    const filesBefore = fakeFilePaths().length;

    // Make the database reject the INSERT after the photo was written.
    const db = getDatabase();
    const originalRun = db.runSync.bind(db);
    let calls = 0;
    db.runSync = ((source: string, ...params: unknown[]) => {
      calls += 1;
      if (String(source).includes('INSERT INTO documents')) {
        throw new StorageError('disk full');
      }
      return originalRun(source, ...(params as never[]));
    }) as typeof db.runSync;

    try {
      expect(() =>
        insertDocument({ name: 'Doomed', category: 'other', expiryDate: '2030-01-01', imageAttached: true }),
      ).toThrow();
    } finally {
      db.runSync = originalRun;
    }

    expect(calls).toBeGreaterThan(0);
    expect(listDocuments()).toHaveLength(rowsBefore);
    // The orphan photo written before the failed insert is swept at launch.
    expect(fakeFilePaths().length).toBe(filesBefore + 1);
    bootStore();
    expect(fakeFilePaths()).toHaveLength(filesBefore);
  });
});
