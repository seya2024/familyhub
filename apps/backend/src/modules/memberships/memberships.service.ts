/**
 * FamilyHub - apps/backend/src/modules/memberships/memberships.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MembershipRole, MembershipStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
/** export class definition. */
export class MembershipsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Handles this operation. */
  async requireActiveMembership(familyId: string, userId: string) {
    const membership = await this.prisma.familyMembership.findUnique({
      where: { familyId_userId: { familyId, userId } },
      include: { family: true, user: { include: { profile: true } } },
    });
    if (!membership || membership.status !== MembershipStatus.active || membership.family.deletedAt) {
      throw new ForbiddenException('Active family membership required');
    }
    return membership;
  }

  /** Handles this operation. */
  async requireRole(familyId: string, userId: string, roles: MembershipRole[]) {
    const membership = await this.requireActiveMembership(familyId, userId);
    if (!roles.includes(membership.role)) throw new ForbiddenException('Insufficient family role');
    return membership;
  }

  /** Handles this operation. */
  async listMembers(familyId: string, userId: string) {
    await this.requireActiveMembership(familyId, userId);
    const members = await this.prisma.familyMembership.findMany({
      where: { familyId },
      include: { user: { include: { profile: true } } },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });
    const now = Date.now();
    // Online if heartbeat seen within last 2 minutes.
    return members.map((m: any) => ({
      ...m,
      isOnline: !!m.user?.lastActiveAt && (now - new Date(m.user.lastActiveAt).getTime()) < 2 * 60 * 1000,
      lastActiveAt: m.user?.lastActiveAt ?? null,
    }));
  }

  /** Handles this operation. */
  async getMyFamilies(userId: string) {
    return this.prisma.familyMembership.findMany({
      where: { userId, status: { in: [MembershipStatus.active, MembershipStatus.pending_approval] } }, // keep archived/inactive spaces in history for reactivation
      include: { family: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Handles this operation. */
  async changeRole(familyId: string, actorUserId: string, memberId: string, role: MembershipRole) {
    const actor = await this.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin]);
    const target = await this.prisma.familyMembership.findUnique({ where: { id: memberId } });
    if (!target || target.familyId !== familyId) throw new NotFoundException('Member not found');
    if (target.role === MembershipRole.owner) throw new ForbiddenException('Owner role cannot be changed here');
    if (role === MembershipRole.owner && actor.role !== MembershipRole.owner) throw new ForbiddenException('Only owner can transfer ownership');
    if (role === MembershipRole.owner) {
      return this.prisma.$transaction(async (tx) => {
        await tx.familyMembership.update({ where: { id: actor.id }, data: { role: MembershipRole.admin } });
        return tx.familyMembership.update({ where: { id: target.id }, data: { role: MembershipRole.owner, status: MembershipStatus.active } });
      });
    }
    return this.prisma.familyMembership.update({ where: { id: target.id }, data: { role } });
  }

  /** Handles this operation. */
  async removeMember(familyId: string, actorUserId: string, memberId: string) {
    await this.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin]);
    const target = await this.prisma.familyMembership.findUnique({ where: { id: memberId } });
    if (!target || target.familyId !== familyId) throw new NotFoundException('Member not found');
    if (target.role === MembershipRole.owner) throw new ForbiddenException('Owner cannot be removed');
    return this.prisma.familyMembership.update({ where: { id: memberId }, data: { status: MembershipStatus.removed } });
  }
}
