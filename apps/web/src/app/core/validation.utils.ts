/**
 * Shared frontend validation helpers (keeps forms modular and consistent).
 */
export function normalizePhone(input: string): string {
  const p = (input || '').replace(/[\s()-]/g, '');
  if (/^0[79]\d{8}$/.test(p)) return '+251' + p.slice(1);
  if (/^\+251\d{9}$/.test(p)) return p;
  return p;
}
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((email || '').trim());
}
export function isValidEthiopianPhone(input: string): boolean {
  const p = (input || '').replace(/[\s()-]/g, '');
  return /^(\+251\d{9}|0[79]\d{8})$/.test(p);
}
export function isValidPersonName(name: string): boolean {
  return /^[\p{L} ]+$/u.test((name || '').trim());
}
export function dobLimitsYears(minAge = 1, maxAge = 100) {
  const today = new Date(); today.setHours(0,0,0,0);
  const maxDob = new Date(today); maxDob.setFullYear(maxDob.getFullYear() - minAge);
  const minDob = new Date(today); minDob.setFullYear(minDob.getFullYear() - maxAge);
  const iso = (d: Date) => d.toISOString().slice(0,10);
  return { minDob: iso(minDob), maxDob: iso(maxDob), minDobDate: minDob, maxDobDate: maxDob };
}
export function validateDob(value: string, minAge = 1, maxAge = 100): string | null {
  const dob = value ? new Date(value) : null;
  if (!dob || Number.isNaN(dob.getTime())) return 'Please enter a valid date of birth.';
  const { minDobDate, maxDobDate } = dobLimitsYears(minAge, maxAge);
  if (dob > maxDobDate) return `Age must be at least ${minAge} year.`;
  if (dob < minDobDate) return `Age cannot be more than ${maxAge} years.`;
  return null;
}
