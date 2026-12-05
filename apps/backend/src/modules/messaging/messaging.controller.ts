/**
 * FamilyHub - apps/backend/src/modules/messaging/messaging.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { MessagingService } from './messaging.service';
@Controller()
/** export class definition. */
export class MessagingController {
  constructor(private readonly messaging: MessagingService) {}
  @Post('families/:familyId/conversations') create(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: any) { return this.messaging.createConversation(familyId, user.userId, body); }
  @Get('families/:familyId/conversations') list(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) { return this.messaging.listConversations(familyId, user.userId); }
  @Get('conversations/:conversationId/messages') messages(@Param('conversationId') id: string, @CurrentUser() user: AuthUser) { return this.messaging.listMessages(id, user.userId); }
  @Post('conversations/:conversationId/messages') send(@Param('conversationId') id: string, @CurrentUser() user: AuthUser, @Body() body: { body?: string; mediaAssetId?: string }) { return this.messaging.sendMessage(id, user.userId, body.body || '', body.mediaAssetId); }
}
