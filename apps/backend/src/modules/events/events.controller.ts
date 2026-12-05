/**
 * FamilyHub - apps/backend/src/modules/events/events.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { EventsService } from './events.service';
@Controller()
/** export class definition. */
export class EventsController {
  constructor(private readonly events: EventsService) {}
  @Get('families/:familyId/events') list(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.events.list(familyId, user.userId); }
  @Post('families/:familyId/events') create(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: any) { return this.events.create(familyId, user.userId, body); }
  @Get('events/:eventId') get(@Param('eventId') id: string, @CurrentUser() user: AuthUser) { return this.events.get(id, user.userId); }
  @Post('events/:eventId/rsvp') rsvp(@Param('eventId') id: string, @CurrentUser() user: AuthUser, @Body() body: { status: string }) { return this.events.rsvp(id, user.userId, body.status); }
}
