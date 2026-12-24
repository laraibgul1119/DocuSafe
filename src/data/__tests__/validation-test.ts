import { DocumentValidationError, validateDocumentInput } from '@/data/document-store';

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }));
jest.mock('expo-file-system', () => ({}));

const valid = {
  name: 'Passport',
  category: 'passport' as const,
  expiryDate: '2030-06-15',
  issueDate: '2020-06-15',
};

describe('validateDocumentInput (documentation 9.7)', () => {
  test('accepts a fully valid input', () => {
    expect(validateDocumentInput(valid)).toEqual({});
  });

  test('accepts input without an issue date', () => {
    expect(validateDocumentInput({ ...valid, issueDate: undefined })).toEqual({});
  });

  test('requires a name', () => {
    expect(validateDocumentInput({ ...valid, name: '' }).name).toBe(
      'Enter a name for this document.',
    );
    expect(validateDocumentInput({ ...valid, name: '   ' }).name).toBe(
      'Enter a name for this document.',
    );
  });

  test('requires a category', () => {
    const result = validateDocumentInput({ name: 'Passport', expiryDate: '2030-06-15' });
    expect(result.category).toBe('Choose the kind of document you are saving.');
  });

  test('requires an expiry date', () => {
    const result = validateDocumentInput({ name: 'Passport', category: 'passport' });
    expect(result.expiryDate).toBe('Choose the date this document expires.');
  });

  test('rejects a malformed expiry date', () => {
    expect(validateDocumentInput({ ...valid, expiryDate: '15-06-2030' }).expiryDate).toBe(
      'Choose a valid expiry date.',
    );
    expect(validateDocumentInput({ ...valid, expiryDate: '2030-6-15' }).expiryDate).toBe(
      'Choose a valid expiry date.',
    );
  });

  test('rejects an impossible expiry date such as Feb 31', () => {
    expect(validateDocumentInput({ ...valid, expiryDate: '2030-02-31' }).expiryDate).toBe(
      'Choose a valid expiry date.',
    );
  });

  test('rejects a malformed issue date', () => {
    expect(validateDocumentInput({ ...valid, issueDate: 'not-a-date' }).issueDate).toBe(
      'Choose a valid issue date.',
    );
  });

  test('rejects an issue date later than the expiry date', () => {
    const result = validateDocumentInput({ ...valid, issueDate: '2031-01-01' });
    expect(result.issueDate).toBe('The issue date cannot be later than the expiry date.');
  });

  test('allows the issue date to equal the expiry date', () => {
    expect(validateDocumentInput({ ...valid, issueDate: '2030-06-15' })).toEqual({});
  });

  test('reports every broken field at once', () => {
    const result = validateDocumentInput({ name: '', expiryDate: 'garbage', issueDate: '42' });
    expect(result.name).toBeDefined();
    expect(result.category).toBeDefined();
    expect(result.expiryDate).toBeDefined();
    expect(result.issueDate).toBeDefined();
  });

  test('DocumentValidationError carries the field messages', () => {
    const error = new DocumentValidationError({ name: 'Enter a name for this document.' });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('DocumentValidationError');
    expect(error.fields.name).toBe('Enter a name for this document.');
  });
});
