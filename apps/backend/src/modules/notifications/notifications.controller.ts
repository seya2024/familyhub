/**
 * FamilyHub - apps/backend/src/modules/notifications/notifications.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { NotificationsService } from './notifications.service';
@Controller('notifications')
/** export class definition. */
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}
  @Get() list(@CurrentUser() user: AuthUser) { return this.notifications.list(user.userId); }
  @Get('unread-count') unread(@CurrentUser() user: AuthUser) { return this.notifications.unreadCount(user.userId); }
  @Post(':id/read') read(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.notifications.markRead(user.userId, id); }
  @Post('read-all') readAll(@CurrentUser() user: AuthUser) { return this.notifications.markAllRead(user.userId); }
}
