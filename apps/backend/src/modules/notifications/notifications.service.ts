/**
 * FamilyHub - apps/backend/src/modules/notifications/notifications.service.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/prisma/prisma.service';

@Injectable()
/** export class definition. */
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}
  list(userId: string) { return this.prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 100 }); }
  unreadCount(userId: string) { return this.prisma.notification.count({ where: { userId, readAt: null } }).then((count) => ({ count })); }
  markRead(userId: string, id: string) { return this.prisma.notification.updateMany({ where: { id, userId }, data: { readAt: new Date() } }); }
  markAllRead(userId: string) { return this.prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } }); }
  create(data: { userId: string; familyId?: string; type: string; title: string; body?: string; dataJson?: any }) { return this.prisma.notification.create({ data: { ...data, dataJson: data.dataJson ?? {} } }); }
}
