/**
 * Family-level permission map. Family roles are independent from platform admin.
 * Do not grant family admins unrestricted access to members' private accounts/content.
 */
export type FamilyRole = 'owner' | 'admin' | 'member' | 'restricted_member';

export const FamilyPermissions = {
  inviteMembers: ['owner','admin'],
  approveInvitations: ['owner','admin'],
  removeMembers: ['owner','admin'],
  publishEvents: ['owner','admin','member'],
  shareContent: ['owner','admin','member'],
  manageFamilySettings: ['owner','admin'],
  closeFamilySpace: ['owner'],
  transferOwnership: ['owner'],
} as const;

export type FamilyPermission = keyof typeof FamilyPermissions;

export function canFamily(role: string | null | undefined, permission: FamilyPermission): boolean {
  if (!role) return false;
  return (FamilyPermissions[permission] as readonly string[]).includes(role);
}
