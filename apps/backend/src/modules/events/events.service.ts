/**
 * FamilyHub - apps/backend/src/modules/events/events.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';

@Injectable()
/** export class definition. */
export class EventsService {
  constructor(private readonly prisma: PrismaService, private readonly memberships: MembershipsService) {}
  /** Handles this operation. */
  async list(familyId: string, userId: string) { await this.memberships.requireActiveMembership(familyId, userId); return this.prisma.familyEvent.findMany({ where: { familyId, deletedAt: null }, include: { attendees: true }, orderBy: { startAtUtc: 'asc' } }); }
  /** Handles this operation. */
  async create(familyId: string, userId: string, dto: any) {
    const m = await this.memberships.requireActiveMembership(familyId, userId);
    return this.prisma.familyEvent.create({ data: { familyId, createdByMembershipId: m.id, title: dto.title, description: dto.description, location: dto.location, startAtUtc: new Date(dto.startAtUtc), endAtUtc: new Date(dto.endAtUtc), timezone: dto.timezone ?? 'UTC', recurrenceRule: dto.recurrenceRule } });
  }
  /** Handles this operation. */
  async get(eventId: string, userId: string) { const ev = await this.prisma.familyEvent.findUnique({ where: { id: eventId }, include: { attendees: { include: { member: { include: { user: { include: { profile: true } } } } } } } }); if (!ev) throw new NotFoundException('Event not found'); await this.memberships.requireActiveMembership(ev.familyId, userId); return ev; }
  /** Handles this operation. */
  async rsvp(eventId: string, userId: string, status: any) { const ev = await this.prisma.familyEvent.findUnique({ where: { id: eventId } }); if (!ev) throw new NotFoundException('Event not found'); const m = await this.memberships.requireActiveMembership(ev.familyId, userId); return this.prisma.eventAttendee.upsert({ where: { eventId_membershipId: { eventId, membershipId: m.id } }, create: { eventId, familyId: ev.familyId, membershipId: m.id, rsvpStatus: status, respondedAt: new Date() }, update: { rsvpStatus: status, respondedAt: new Date() } }); }
}
