/**
 * Turns an e-mail such as `mary.jane+docs@example.com` into a presentable
 * display name (`Mary Jane`) for sign-ins that never asked for one
 * (documentation section 9.2 — the local account stores e-mail + name).
 */
export function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? '';
  const words = local
    .replace(/[._+-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 'DocuSafe user';
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
