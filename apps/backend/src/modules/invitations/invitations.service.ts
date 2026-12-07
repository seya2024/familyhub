/**
 * Invitations service.
 *
 * Handles invite creation, preview, acceptance, and invite management.
 * Tokens are stored as hashes (never plain text) for safety.
 */
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { InvitationStatus, MembershipRole, MembershipStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';

@Injectable()
export class InvitationsService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService) {}

  // Normalize phone values so invite matching works across common formats.
  private normalizePhone(raw?: string | null) {
    const v = (raw || '').trim().replace(/[\s()-]/g, '');
    if (!v) return null;
    if (/^\+251\d{9}$/.test(v)) return v;
    if (/^0[79]\d{8}$/.test(v)) return '+251' + v.slice(1);
    return v;
  }
  private phoneCandidates(raw?: string | null) {
    const v = (raw || '').trim().replace(/[\s()-]/g, '');
    const out = new Set<string>();
    if (v) out.add(v);
    const n = this.normalizePhone(v); if (n) out.add(n);
    if (/^\+251\d{9}$/.test(v)) out.add('0' + v.slice(4));
    if (/^0[79]\d{8}$/.test(v)) out.add('+251' + v.slice(1));
    return [...out];
  }

  async create(familyId: string, actorUserId: string, dto: { email?: string; phone?: string; role?: MembershipRole; relationship?: string }) {
    const actor = await this.memberships.requireRole(familyId, actorUserId, [MembershipRole.owner, MembershipRole.admin, MembershipRole.moderator]);
    const email = dto.email?.toLowerCase().trim() || null;
    const phone = this.normalizePhone(dto.phone);
    if (!email && !phone) throw new BadRequestException('Email or phone number is required');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('Please enter a valid email address');
    if (dto.phone && !phone) throw new BadRequestException('Please enter a valid phone number');
    if (phone && !/^(\+251\d{9}|0[79]\d{8})$/.test((dto.phone||'').replace(/[\s()-]/g,'')) && !/^\+251\d{9}$/.test(phone)) throw new BadRequestException('Phone must be 09..., 07..., or +251... format');

    // Prevent duplicate pending invitation for same target in this family
    const pending = await this.prisma.familyInvitation.findFirst({
      where: {
        familyId,
        status: InvitationStatus.pending,
        expiresAt: { gt: new Date() },
        OR: [
          ...(email ? [{ targetEmail: email }] : []),
          ...(phone ? [{ targetPhone: { in: this.phoneCandidates(dto.phone) } }] : []),
        ],
      },
    });
    if (pending) throw new BadRequestException('A pending invitation already exists for this email/phone');

    const token = randomBytes(32).toString('base64url');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + Number(process.env.INVITE_TTL_DAYS ?? 7) * 24 * 60 * 60 * 1000);
    const invitation = await this.prisma.familyInvitation.create({
      data: {
        familyId,
        invitedByMembershipId: actor.id,
        targetEmail: email,
        targetPhone: phone,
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

  /** Show invite details for the landing page (public, token-based). */
  async preview(token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const invitation = await this.prisma.familyInvitation.findUnique({ where: { tokenHash }, include: { family: { select: { id: true, name: true } } } });
    if (!invitation) throw new NotFoundException('Invitation not found');
    return {
      id: invitation.id,
      familyId: invitation.familyId,
      familyName: (invitation as any).family?.name,
      targetEmail: invitation.targetEmail,
      targetPhone: invitation.targetPhone,
      relationship: (invitation as any).relationship,
      role: invitation.role,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
    };
  }

  /** Accept an invite and add the user to the family (after checks). */
  async accept(token: string, userId: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const invitation = await this.prisma.familyInvitation.findUnique({ where: { tokenHash } });
    if (!invitation || invitation.status !== InvitationStatus.pending) throw new NotFoundException('Invitation not found');
    if (invitation.expiresAt < new Date()) {
      await this.prisma.familyInvitation.update({ where: { id: invitation.id }, data: { status: InvitationStatus.expired } });
      throw new BadRequestException('Invitation expired');
    }
    // If invitation was targeted to a specific email/phone, require the accepting user to match.
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, phone: true } });
    if (!user) throw new NotFoundException('User not found');
    if (invitation.targetEmail && (user.email || '').toLowerCase() !== invitation.targetEmail.toLowerCase()) {
      throw new BadRequestException('This invitation was sent to a different email address');
    }
    if (invitation.targetPhone) {
      const targets = this.phoneCandidates(invitation.targetPhone);
      const userPhones = this.phoneCandidates(user.phone);
      const match = userPhones.some((p) => targets.includes(p));
      if (!match) throw new BadRequestException('This invitation was sent to a different phone number');
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.familyInvitation.update({ where: { id: invitation.id }, data: { status: InvitationStatus.accepted, acceptedAt: new Date(), respondedAt: new Date(), targetUserId: userId } });
      const existing = await tx.familyMembership.findUnique({ where: { familyId_userId: { familyId: invitation.familyId, userId } } });
      if (existing) {
        return tx.familyMembership.update({ where: { id: existing.id }, data: { status: MembershipStatus.active, role: invitation.role, relationship: (invitation as any).relationship ?? existing.relationship, joinedAt: existing.joinedAt ?? new Date() } });
      }
      return tx.familyMembership.create({
        data: { familyId: invitation.familyId, userId, role: invitation.role, status: MembershipStatus.active, joinedAt: new Date(), invitedByMembershipId: invitation.invitedByMembershipId, relationship: (invitation as any).relationship ?? null },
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
    return this.prisma.familyInvitation.update({ where: { id: invitationId }, data: { status: InvitationStatus.revoked } });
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

