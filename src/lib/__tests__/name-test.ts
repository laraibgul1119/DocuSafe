import { nameFromEmail } from '@/lib/name';

describe('nameFromEmail (9.2 local account)', () => {
  test('capitalises the local part of a plain address', () => {
    expect(nameFromEmail('mary@example.com')).toBe('Mary');
    expect(nameFromEmail('maryjane@example.com')).toBe('Maryjane');
  });

  test('splits on dots, underscores and dashes', () => {
    expect(nameFromEmail('mary.jane@example.com')).toBe('Mary Jane');
    expect(nameFromEmail('mary_jane-doe@example.com')).toBe('Mary Jane Doe');
    expect(nameFromEmail('mary.jane+docs@example.com')).toBe('Mary Jane Docs');
  });

  test('keeps existing capitalisation of later letters', () => {
    expect(nameFromEmail('mJavEDoe@example.com')).toBe('MJavEDoe');
  });

  test('falls back to a generic name for an unusable address', () => {
    expect(nameFromEmail('@example.com')).toBe('DocuSafe user');
    expect(nameFromEmail('...@example.com')).toBe('DocuSafe user');
  });

  test('never returns an empty name', () => {
    for (const email of ['@x.y', '...@x.y', 'a@x.y']) {
      expect(nameFromEmail(email).trim().length).toBeGreaterThan(0);
    }
  });
});
