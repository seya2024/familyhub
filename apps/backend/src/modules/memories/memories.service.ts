/**
 * FamilyHub - apps/backend/src/modules/memories/memories.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';

@Injectable()
/** export class definition. */
export class MemoriesService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService) {}
  /** Handles this operation. */
  async list(familyId: string, userId: string) { await this.memberships.requireActiveMembership(familyId, userId); return this.prisma.memory.findMany({ where: { familyId, deletedAt: null }, include: { media: { include: { media: true } } }, orderBy: { memoryDate: 'desc' } }); }
  /** Handles this operation. */
  async create(familyId: string, userId: string, dto: { title: string; description?: string; memoryDate?: string; category?: string }) { const m = await this.memberships.requireActiveMembership(familyId, userId); return this.prisma.memory.create({ data: { familyId, createdByMembershipId: m.id, title: dto.title, description: dto.description, memoryDate: dto.memoryDate ? new Date(dto.memoryDate) : undefined, category: dto.category ?? 'historical' } }); }
  /** Handles this operation. */
  async get(memoryId: string, userId: string) { const mem = await this.prisma.memory.findUnique({ where: { id: memoryId }, include: { media: { include: { media: true } }, comments: true } }); if (!mem) throw new NotFoundException('Memory not found'); await this.memberships.requireActiveMembership(mem.familyId, userId); return mem; }
}
