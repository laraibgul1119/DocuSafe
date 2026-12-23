import type { DocumentCategory } from '@/data/categories';
import {
  StorageError,
  getDatabase,
} from '@/data/database';
import type { DocumentInput, DocumentRecord } from '@/data/documents';
import { startOfToday, parseISODate, toISODate } from '@/lib/dates';
import { deleteImage, removeUnreferencedImages, resolveImagePath, saveDocumentImage, saveSampleImage } from '@/lib/images';

/**
 * Data-access layer, as designed in documentation section 9.4. Every screen
 * goes through these six operations (plus the launch sweep):
 *
 * - listDocuments    read all rows ordered by expiry date
 * - getDocument      read one row by id
 * - insertDocument   validate, store the photo, insert the row
 * - updateDocument   validate, replace the photo if it changed, update the row
 * - deleteDocument   delete the row, then its photo file
 * - settings         notifications preference and local account
 *
 * Validation runs before any write, so an invalid form can never produce a
 * partial record (documentation section 9.7).
 *
 * A new account starts with an empty vault: the sample records older builds
 * shipped with are recognised by their fixed ids and removed at launch.
 */

export type DocumentValidationField = 'name' | 'category' | 'expiryDate' | 'issueDate';

export type DocumentValidationFields = Partial<Record<DocumentValidationField, string>>;

export class DocumentValidationError extends Error {
  readonly fields: DocumentValidationFields;

  constructor(fields: DocumentValidationFields) {
    super('Some fields need to be corrected before this document can be saved.');
    this.name = 'DocumentValidationError';
    this.fields = fields;
  }
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  // Round-tripping rejects impossible dates such as 2026-02-31, because they
  // roll over to another day when parsed.
  return toISODate(parseISODate(value)) === value;
}

/**
 * Field-level checks from documentation section 9.7. Returns the messages
 * that belong under each form field, or an empty object when the input is
 * valid.
 */
export function validateDocumentInput(input: Partial<DocumentInput>): DocumentValidationFields {
  const fields: DocumentValidationFields = {};

  if (!input.name?.trim()) fields.name = 'Enter a name for this document.';
  if (!input.category) fields.category = 'Choose the kind of document you are saving.';

  if (!input.expiryDate) {
    fields.expiryDate = 'Choose the date this document expires.';
  } else if (!isValidIsoDate(input.expiryDate)) {
    fields.expiryDate = 'Choose a valid expiry date.';
  }

  if (input.issueDate) {
    if (!isValidIsoDate(input.issueDate)) {
      fields.issueDate = 'Choose a valid issue date.';
    } else if (
      input.expiryDate &&
      isValidIsoDate(input.expiryDate) &&
      input.issueDate > input.expiryDate
    ) {
      fields.issueDate = 'The issue date cannot be later than the expiry date.';
    }
  }

  return fields;
}

type DocumentRow = {
  id: string;
  name: string;
  category: string;
  reference: string | null;
  issue_date: string | null;
  expiry_date: string;
  image_path: string | null;
  notes: string | null;
  reminder_enabled: number;
  created_at: string;
  updated_at: string | null;
};

function toRecord(row: DocumentRow): DocumentRecord {
  return {
    id: row.id,
    name: row.name,
    category: row.category as DocumentCategory,
    reference: row.reference ?? undefined,
    issueDate: row.issue_date ?? undefined,
    expiryDate: row.expiry_date,
    notes: row.notes ?? undefined,
    imageAttached: row.image_path !== null,
    imagePath: row.image_path ?? undefined,
    remindersEnabled: row.reminder_enabled === 1,
    createdAt: row.created_at,
  };
}

function getRow(id: string): DocumentRow | undefined {
  return (
    getDatabase().getFirstSync<DocumentRow>('SELECT * FROM documents WHERE id = ?', id) ?? undefined
  );
}

function referenceExists(reference: string, excludeId?: string): boolean {
  const db = getDatabase();
  const row = excludeId
    ? db.getFirstSync<{ id: string }>(
        'SELECT id FROM documents WHERE reference = ? AND id != ?',
        reference,
        excludeId,
      )
    : db.getFirstSync<{ id: string }>('SELECT id FROM documents WHERE reference = ?', reference);
  return row !== null;
}

/**
 * Uses the reference the user typed when it is free; a duplicate or an empty
 * value gets a generated `DS-XX-######` code instead (documentation 9.7).
 */
function buildReference(input: DocumentInput, excludeId?: string): string {
  const typed = input.reference?.trim();
  if (typed && !referenceExists(typed, excludeId)) return typed;

  const prefix = input.category.slice(0, 2).toUpperCase();
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const number = Math.floor(100000 + Math.random() * 900000);
    const candidate = `DS-${prefix}-${number}`;
    if (!referenceExists(candidate, excludeId)) return candidate;
  }

  return `DS-${prefix}-${Date.now()}`;
}

/**
 * Writes the photo file first: a row is only inserted once its file exists.
 * A photo that cannot be written never blocks the record (documentation 9.3).
 *
 * - A photo the user just picked (`imageUri`) is copied into private storage.
 * - Otherwise a record that is still marked attached keeps the file it has,
 *   or gains a placeholder when that file has gone missing.
 */
function storeImage(input: DocumentInput, existingPath: string | null = null): string | null {
  if (input.imageUri) {
    try {
      return saveDocumentImage(input.imageUri);
    } catch {
      // The copy failed: keep the photo the record already had rather than
      // attaching a placeholder, and never let it block the save.
      return existingPath;
    }
  }

  if (!input.imageAttached) return null;
  try {
    return existingPath && resolveImagePath(existingPath) ? existingPath : saveSampleImage();
  } catch {
    return null;
  }
}

function insertRow(record: DocumentRecord, imagePath: string | null): void {
  getDatabase().runSync(
    `INSERT INTO documents
       (id, name, category, reference, issue_date, expiry_date, image_path, notes, reminder_enabled, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    record.id,
    record.name,
    record.category,
    record.reference ?? null,
    record.issueDate ?? null,
    record.expiryDate,
    imagePath,
    record.notes ?? null,
    record.remindersEnabled === false ? 0 : 1,
    record.createdAt,
  );
}

/** Reads every row ordered by expiry date, as the dashboard expects. */
export function listDocuments(): DocumentRecord[] {
  const rows = getDatabase().getAllSync<DocumentRow>(
    'SELECT * FROM documents ORDER BY expiry_date ASC, created_at DESC',
  );
  return rows.map(toRecord);
}

/** Reads one record, or undefined when the id is unknown. */
export function getDocument(id: string): DocumentRecord | undefined {
  const row = getRow(id);
  return row ? toRecord(row) : undefined;
}

/** Validates and inserts a new record, returning the saved record. */
export function insertDocument(input: DocumentInput): DocumentRecord {
  const fields = validateDocumentInput(input);
  if (Object.keys(fields).length > 0) throw new DocumentValidationError(fields);

  const imagePath = storeImage(input);
  const record: DocumentRecord = {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: input.name.trim(),
    category: input.category,
    issueDate: input.issueDate,
    expiryDate: input.expiryDate,
    notes: input.notes?.trim() || undefined,
    reference: buildReference(input),
    imageAttached: imagePath !== null,
    imagePath: imagePath ?? undefined,
    remindersEnabled: input.remindersEnabled ?? true,
    createdAt: toISODate(startOfToday()),
  };

  insertRow(record, imagePath);
  return record;
}

/**
 * Validates and updates a record. The new photo file is written before the
 * row is saved and the previous file is removed after it, so a failed write
 * leaves the previous data untouched (documentation 9.3).
 */
export function updateDocument(id: string, input: DocumentInput): DocumentRecord | undefined {
  const fields = validateDocumentInput(input);
  if (Object.keys(fields).length > 0) throw new DocumentValidationError(fields);

  const existing = getRow(id);
  if (!existing) return undefined;

  // The new photo file is written before the row: a picked photo replaces
  // the current one, an unchanged photo keeps its file, and removing the
  // photo leaves no path behind.
  const imagePath = storeImage(input, existing.image_path);
  const staleImagePath = existing.image_path !== imagePath ? existing.image_path : null;

  const record: DocumentRecord = {
    id,
    name: input.name.trim(),
    category: input.category,
    issueDate: input.issueDate,
    expiryDate: input.expiryDate,
    notes: input.notes?.trim() || undefined,
    reference: buildReference(input, id),
    imageAttached: imagePath !== null,
    imagePath: imagePath ?? undefined,
    remindersEnabled: input.remindersEnabled ?? true,
    createdAt: existing.created_at,
  };

  getDatabase().runSync(
    `UPDATE documents
        SET name = ?, category = ?, reference = ?, issue_date = ?, expiry_date = ?,
            image_path = ?, notes = ?, reminder_enabled = ?, updated_at = ?
      WHERE id = ?`,
    record.name,
    record.category,
    record.reference ?? null,
    record.issueDate ?? null,
    record.expiryDate,
    imagePath,
    record.notes ?? null,
    record.remindersEnabled === false ? 0 : 1,
    toISODate(startOfToday()),
    id,
  );

  // The old file is removed only after the new row has been saved.
  if (staleImagePath) deleteImage(staleImagePath);

  return getDocument(id);
}

/** Deletes a record's row, then its photo file. */
export function deleteDocument(id: string): void {
  const existing = getRow(id);
  if (!existing) return;

  getDatabase().runSync('DELETE FROM documents WHERE id = ?', id);
  if (existing.image_path) deleteImage(existing.image_path);
}

/**
 * The sample records older builds seeded on first launch. New accounts must
 * start with an empty vault, so these rows are recognised by their fixed ids
 * and removed; rows the user created always carry a generated id.
 */
const LEGACY_SEED_IDS = [
  'doc-license',
  'doc-passport',
  'doc-insurance',
  'doc-id',
  'doc-registration',
  'doc-visa',
];

function removeLegacySeedDocuments(): void {
  const db = getDatabase();
  const placeholders = LEGACY_SEED_IDS.map(() => '?').join(', ');
  const rows = db.getAllSync<{ id: string }>(
    `SELECT id FROM documents WHERE id IN (${placeholders})`,
    ...LEGACY_SEED_IDS,
  );
  if (rows.length === 0) return;

  // The rows go first; any photo files they pointed at are unreferenced
  // afterwards and swept below, so a failure can never leave orphans.
  db.withTransactionSync(() => {
    for (const row of rows) {
      db.runSync('DELETE FROM documents WHERE id = ?', row.id);
    }
  });
}

/** Removes photo files that no record points to (documentation 9.3). */
function sweepUnusedImages(): void {
  const rows = getDatabase().getAllSync<{ image_path: string }>(
    'SELECT image_path FROM documents WHERE image_path IS NOT NULL',
  );
  removeUnreferencedImages(rows.map((row) => row.image_path));
}

export type StoreBoot =
  | { ok: true; documents: DocumentRecord[] }
  | { ok: false; message: string };

/**
 * Called once when the app starts: opens the database, removes the sample
 * records older builds shipped with, sweeps leftover photo files and reads
 * all rows (documentation section 9.6). A failure never throws; it is
 * reported so the app can offer a retry without touching any stored record.
 */
export function bootStore(): StoreBoot {
  try {
    removeLegacySeedDocuments();
    sweepUnusedImages();
    return { ok: true, documents: listDocuments() };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof StorageError
          ? error.message
          : 'Your stored records could not be read right now.',
    };
  }
}
