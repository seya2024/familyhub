/**
 * FamilyHub - apps/backend/src/modules/invitations/invitations.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { InvitationStatus, MembershipRole, MembershipStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';

@Injectable()
/** export class definition. */
export class InvitationsService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService) {}

  /** Creates a family invitation with optional relationship label. */
  async create(familyId: string, actorUserId: string, dto: { email?: string; phone?: string; role?: MembershipRole; relationship?: string }) {
    const actor = await this.memberships.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin, MembershipRole.moderator]);
    if (!dto.email && !dto.phone) throw new BadRequestException('email or phone is required');
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + Number(process.env.INVITE_TTL_DAYS ?? 7) * 24 * 60 * 60 * 1000);
    const invitation = await this.prisma.familyInvitation.create({
      data: {
        familyId,
        invitedByMembershipId: actor.id,
        targetEmail: dto.email?.toLowerCase().trim(),
        targetPhone: dto.phone?.trim(),
        role: dto.role ?? MembershipRole.member,
        relationship: dto.relationship?.trim() || null,
        tokenHash,
        expiresAt,
      },
    });
    return { invitation, token }; // token returned once; caller delivers it
  }

  /** Handles this operation. */
  async list(familyId: string, actorUserId: string) {
    await this.memberships.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin]);
    return this.prisma.familyInvitation.findMany({ where: { familyId }, orderBy: { createdAt: 'desc' } });
  }

  /** Handles this operation. */
  async accept(token: string, userId: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const invitation = await this.prisma.familyInvitation.findUnique({ where: { tokenHash } });
    if (!invitation || invitation.status !== InvitationStatus.pending) throw new NotFoundException('Invitation not found');
    if (invitation.expiresAt < new Date()) {
      await this.prisma.familyInvitation.update({ where: { id: invitation.id }, data: { status: InvitationStatus.expired } });
      throw new BadRequestException('Invitation expired');
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.familyInvitation.update({ where: { id: invitation.id }, data: { status: InvitationStatus.accepted, acceptedAt: new Date(), respondedAt: new Date(), targetUserId: userId } });
      const existing = await tx.familyMembership.findUnique({ where: { familyId_userId: { familyId: invitation.familyId, userId } } });
      if (existing) {
        return tx.familyMembership.update({ where: { id: existing.id }, data: { status: MembershipStatus.pending_approval, role: invitation.role, relationship: (invitation as any).relationship ?? existing.relationship } });
      }
      return tx.familyMembership.create({
        data: { familyId: invitation.familyId, userId, role: invitation.role, status: MembershipStatus.pending_approval, invitedByMembershipId: invitation.invitedByMembershipId, relationship: (invitation as any).relationship ?? null },
      });
    });
  }

  /** Handles this operation. */
  async approve(familyId: string, actorUserId: string, memberId: string) {
    const actor = await this.memberships.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin]);
    const member = await this.prisma.familyMembership.findUnique({ where: { id: memberId } });
    if (!member || member.familyId !== familyId) throw new NotFoundException('Membership not found');
    return this.prisma.familyMembership.update({
      where: { id: memberId },
      data: { status: MembershipStatus.active, approvedByMembershipId: actor.id, joinedAt: new Date() },
    });
  }

  /** Handles this operation. */
  async reject(familyId: string, actorUserId: string, memberId: string) {
    await this.memberships.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin]);
    const member = await this.prisma.familyMembership.findUnique({ where: { id: memberId } });
    if (!member || member.familyId !== familyId) throw new NotFoundException('Membership not found');
    return this.prisma.familyMembership.update({ where: { id: memberId }, data: { status: MembershipStatus.rejected } });
  }

  /** Cancels a pending invitation. */
  async cancel(familyId: string, actorUserId: string, invitationId: string) {
    await this.memberships.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin, MembershipRole.moderator]);
    const invite = await this.prisma.familyInvitation.findFirst({ where: { id: invitationId, familyId } });
    if (!invite) throw new NotFoundException('Invitation not found');
    return this.prisma.familyInvitation.update({ where: { id: invitationId }, data: { status: 'revoked' as any } });
  }

  /** Resends an invitation with a fresh token. */
  async resend(familyId: string, actorUserId: string, invitationId: string) {
    await this.memberships.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin, MembershipRole.moderator]);
    const invite = await this.prisma.familyInvitation.findFirst({ where: { id: invitationId, familyId } });
    if (!invite) throw new NotFoundException('Invitation not found');
    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const updated = await this.prisma.familyInvitation.update({ where: { id: invitationId }, data: { status: 'pending' as any, tokenHash, expiresAt: new Date(Date.now() + 7 * 86400000) } });
    return { invitation: updated, token };
  }
}

