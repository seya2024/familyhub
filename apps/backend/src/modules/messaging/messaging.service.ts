/**
 * FamilyHub - apps/backend/src/modules/messaging/messaging.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';
import { RealtimeGateway } from './realtime.gateway';

@Injectable()
/** export class definition. */
export class MessagingService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService, private readonly realtime: RealtimeGateway) {}

  /** Handles this operation. */
  async createConversation(familyId: string, userId: string, dto: { memberIds: string[]; title?: string; type?: 'direct' | 'family_group' }) {
    const me = await this.memberships.requireActiveMembership(familyId, userId);
    const memberIds = Array.from(new Set([me.id, ...dto.memberIds]));
    return this.prisma.conversation.create({
      data: { familyId, type: dto.type ?? 'direct', title: dto.title, createdByMembershipId: me.id, members: { create: memberIds.map((id) => ({ membershipId: id, familyId })) } },
      include: { members: true },
    });
  }

  /** Handles this operation. */
  async listConversations(familyId: string, userId: string) {
    const me = await this.memberships.requireActiveMembership(familyId, userId);
    return this.prisma.conversation.findMany({ where: { familyId, members: { some: { membershipId: me.id } } }, include: { members: { include: { member: { include: { user: { include: { profile: true } } } } } }, messages: { take: 1, orderBy: { createdAt: 'desc' } } }, orderBy: { lastMessageAt: 'desc' } });
  }

  /** Handles this operation. */
  async listMessages(conversationId: string, userId: string) {
    const conv = await this.prisma.conversation.findUnique({ where: { id: conversationId }, include: { members: true } });
    if (!conv) throw new NotFoundException('Conversation not found');
    const me = await this.memberships.requireActiveMembership(conv.familyId, userId);
    if (!conv.members.some((m) => m.membershipId === me.id)) throw new ForbiddenException('Not a conversation member');
    return this.prisma.message.findMany({ where: { conversationId, deletedAt: null }, include: { sender: { include: { user: { include: { profile: true } } } }, media: { include: { media: true } } }, orderBy: { createdAt: 'asc' }, take: 100 });
  }

  /** Handles this operation. */
  async sendMessage(conversationId: string, userId: string, body: string, mediaAssetId?: string) {
    const conv = await this.prisma.conversation.findUnique({ where: { id: conversationId }, include: { members: true } });
    if (!conv) throw new NotFoundException('Conversation not found');
    const me = await this.memberships.requireActiveMembership(conv.familyId, userId);
    if (!conv.members.some((m) => m.membershipId === me.id)) throw new ForbiddenException('Not a conversation member');
    const messageType = mediaAssetId ? 'media' : 'text';
    const [msg] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          conversationId, familyId: conv.familyId, senderMembershipId: me.id, body: body || '', messageType,
          ...(mediaAssetId ? { media: { create: [{ mediaAssetId, familyId: conv.familyId }] } } : {}),
        },
        include: { sender: { include: { user: { include: { profile: true } } } }, media: { include: { media: true } } },
      }),
      this.prisma.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } }),
    ]);
    // Real-time: emit to conversation room.
    this.realtime.emitToConversation(conversationId, 'message.created', msg);
    return msg;
  }
}
