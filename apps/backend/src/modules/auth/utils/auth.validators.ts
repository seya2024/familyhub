import { BadRequestException } from '@nestjs/common';

/** Shared auth input validators/normalizers (modular, reusable). */
export function normalizeEmail(email: string): string {
  return (email || '').trim().toLowerCase();
}
export function normalizeEthiopianPhone(input: string): string {
  const p = (input || '').replace(/[\s()-]/g, '');
  if (/^0[79]\d{8}$/.test(p)) return '+251' + p.slice(1);
  if (/^\+251\d{9}$/.test(p)) return p;
  throw new BadRequestException('Phone must be a valid number (09..., 07..., or +251...)');
}
export function phoneLookupCandidates(input: string): string[] {
  const raw = (input || '').trim();
  const p = raw.replace(/[\s()-]/g, '');
  const out = new Set<string>();
  if (raw) out.add(raw);
  if (p) out.add(p);
  if (/^0[79]\d{8}$/.test(p)) { out.add('+251' + p.slice(1)); out.add(p); }
  if (/^\+251\d{9}$/.test(p)) { out.add(p); out.add('0' + p.slice(4)); }
  if (/^251\d{9}$/.test(p)) { out.add('+' + p); out.add('0' + p.slice(3)); }
  return [...out];
}
export function assertHumanDob(dateOfBirth: string, minAge = 1, maxAge = 100): Date {
  const dob = new Date(dateOfBirth);
  if (!dateOfBirth || Number.isNaN(dob.getTime())) throw new BadRequestException('Please enter a valid date of birth');
  const today = new Date(); today.setHours(0,0,0,0);
  const minDob = new Date(today); minDob.setFullYear(minDob.getFullYear() - maxAge);
  const maxDob = new Date(today); maxDob.setFullYear(maxDob.getFullYear() - minAge);
  if (dob > maxDob) throw new BadRequestException('Age must be at least 1 year');
  if (dob < minDob) throw new BadRequestException('Age cannot be more than 100 years');
  return dob;
}
