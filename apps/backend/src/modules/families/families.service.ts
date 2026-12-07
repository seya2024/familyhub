/**
 * FamilyHub - apps/backend/src/modules/families/families.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MembershipRole, MembershipStatus } from '@prisma/client';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
/** export class definition. */
export class FamiliesService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService, private readonly notifications: NotificationsService) {}

  /** Handles this operation. */
  async create(userId: string, dto: { name: string; description?: string }) {
    return this.prisma.$transaction(async (tx) => {
      const family = await tx.family.create({
        data: { name: dto.name.trim(), description: dto.description?.trim(), createdBy: userId },
      });
      await tx.familyMembership.create({
        data: { familyId: family.id, userId, role: MembershipRole.owner, status: MembershipStatus.active, joinedAt: new Date() },
      });
      return family;
    });
  }

  /** Handles this operation. */
  async listMine(userId: string) {
    return this.memberships.getMyFamilies(userId);
  }

  /** Handles this operation. */
  async getById(familyId: string, userId: string) {
    await this.memberships.requireActiveMembership(familyId, userId);
    const family = await this.prisma.family.findUnique({ where: { id: familyId } });
    if (!family || family.deletedAt) throw new NotFoundException('Family not found');
    return family;
  }

  /** Handles this operation. */
  async update(familyId: string, userId: string, dto: { name?: string; description?: string }) {
    await this.memberships.requireRole(familyId, userId, [MembershipRole.owner, MembershipRole.admin]);
    return this.prisma.family.update({ where: { id: familyId }, data: { name: dto.name?.trim(), description: dto.description?.trim() } });
  }

  /** Handles this operation. */
  async activate(familyId: string, userId: string) {
    await this.memberships.requireRole(familyId, userId, ['owner']);
    return this.prisma.family.update({ where: { id: familyId }, data: { status: 'active' } });
  }

  /** Transfers family ownership to another active member (owner-only). */
  async transferOwnership(familyId: string, userId: string, targetMembershipId: string) {
    await this.memberships.requireRole(familyId, userId, ['owner']);
    const target = await this.prisma.familyMembership.findFirst({ where: { id: targetMembershipId, familyId, status: 'active' } });
    if (!target) throw new NotFoundException('Target member not found');
    const owner = await this.prisma.familyMembership.findFirst({ where: { familyId, userId, status: 'active' } });
    if (!owner) throw new NotFoundException('Owner membership not found');
    if (target.id === owner.id) return { ok: true };
    await this.prisma.$transaction([
      this.prisma.familyMembership.update({ where: { id: owner.id }, data: { role: 'admin' } }),
      this.prisma.familyMembership.update({ where: { id: target.id }, data: { role: 'owner' } }),
    ]);
    await this.notifications.create({ userId: target.userId, familyId, type: 'ownership_transferred', title: 'You are now the family owner' });
    return { ok: true };
  }

  async archive(familyId: string, userId: string) {
    await this.memberships.requireRole(familyId, userId, [MembershipRole.owner]);
    return this.prisma.family.update({ where: { id: familyId }, data: { status: 'archived' } });
  }

  /** Search posts/members/memories/events in a family (feature: search & filters). */
  async searchFamily(familyId: string, userId: string, q: string) {
    await this.memberships.requireActiveMembership(familyId, userId);
    const query = (q || '').trim();
    if (!query) return { posts: [], members: [], memories: [], events: [] };
    const [posts, members, memories, events] = await Promise.all([
      this.prisma.post.findMany({ where: { familyId, deletedAt: null, body: { contains: query, mode: 'insensitive' } }, take: 20, orderBy: { createdAt: 'desc' }, include: { author: { include: { user: { include: { profile: true } } } } } }),
      this.prisma.familyMembership.findMany({ where: { familyId, user: { OR: [{ email: { contains: query, mode: 'insensitive' } }, { profile: { displayName: { contains: query, mode: 'insensitive' } } }] } }, take: 20, include: { user: { include: { profile: true } } } }),
      this.prisma.memory.findMany({ where: { familyId, deletedAt: null, OR: [{ title: { contains: query, mode: 'insensitive' } }, { description: { contains: query, mode: 'insensitive' } }] }, take: 20, orderBy: { createdAt: 'desc' } }),
      this.prisma.familyEvent.findMany({ where: { familyId, deletedAt: null, OR: [{ title: { contains: query, mode: 'insensitive' } }, { description: { contains: query, mode: 'insensitive' } }] }, take: 20, orderBy: { startAtUtc: 'desc' } }),
    ]);
    return { posts, members, memories, events };
  }

  /** Export family data (feature: data/privacy controls). */
  async exportFamily(familyId: string, userId: string) {
    await this.memberships.requireRole(familyId, userId, [MembershipRole.owner, MembershipRole.admin]);
    const [family, members, posts, memories, events, albums] = await Promise.all([
      this.prisma.family.findUnique({ where: { id: familyId } }),
      this.prisma.familyMembership.findMany({ where: { familyId }, include: { user: { include: { profile: true } } } }),
      this.prisma.post.findMany({ where: { familyId, deletedAt: null }, take: 500, orderBy: { createdAt: 'desc' } }),
      this.prisma.memory.findMany({ where: { familyId, deletedAt: null }, take: 500, orderBy: { createdAt: 'desc' } }),
      this.prisma.familyEvent.findMany({ where: { familyId, deletedAt: null }, take: 500, orderBy: { startAtUtc: 'desc' } }),
      this.prisma.album.findMany({ where: { familyId, deletedAt: null }, take: 500, orderBy: { createdAt: 'desc' } }),
    ]);
    return { exportedAt: new Date().toISOString(), family, members, posts, memories, events, albums };
  }

  /** Report content/issue inside a family (notifies owners/admins). */
  async reportIssue(familyId: string, userId: string, body: { targetType: string; targetId?: string; reason: string }) {
    await this.memberships.requireActiveMembership(familyId, userId);
    const admins = await this.prisma.familyMembership.findMany({ where: { familyId, status: 'active', role: { in: [MembershipRole.owner, MembershipRole.admin] } } });
    const reason = (body.reason || '').trim().slice(0, 500) || 'Reported content';
    await Promise.all(admins.filter((a) => a.userId !== userId).map((a) => this.prisma.notification.create({ data: { userId: a.userId, familyId, type: 'report', title: 'Content reported', body: reason, dataJson: { targetType: body.targetType, targetId: body.targetId || null, reporterUserId: userId } as any } })));
    return { ok: true };
  }

  /** On-this-day memories/posts (feature: memories & on this day). */
  async onThisDay(familyId: string, userId: string) {
    await this.memberships.requireActiveMembership(familyId, userId);
    const now = new Date();
    const month = now.getUTCMonth() + 1; const day = now.getUTCDate();
    // simple approach: fetch recent memories/posts and filter by month/day
    const [memories, posts] = await Promise.all([
      this.prisma.memory.findMany({ where: { familyId, deletedAt: null }, take: 200, orderBy: { createdAt: 'desc' } }),
      this.prisma.post.findMany({ where: { familyId, deletedAt: null }, take: 200, orderBy: { createdAt: 'desc' }, include: { author: { include: { user: { include: { profile: true } } } } } }),
    ]);
    const match = (d?: Date | null) => { if(!d) return false; const dt = new Date(d); return (dt.getUTCMonth()+1)===month && dt.getUTCDate()===day && dt.getUTCFullYear() !== now.getUTCFullYear(); };
    return {
      date: now.toISOString().slice(0,10),
      memories: memories.filter((m:any)=> match(m.memoryDate || m.createdAt)),
      posts: posts.filter((p:any)=> match(p.createdAt)),
    };
  }
}
