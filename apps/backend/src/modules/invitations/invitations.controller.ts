/**
 * FamilyHub - apps/backend/src/modules/invitations/invitations.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { MembershipRole } from '@prisma/client';
import { Public } from '../../common/auth/public.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { InvitationsService } from './invitations.service';

@Controller()
/** export class definition. */
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @Post('families/:familyId/invitations')
  create(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser, @Body() body: { email?: string; phone?: string; role?: MembershipRole; relationship?: string }) {
    return this.invitations.create(familyId, user.userId, body);
  }

  @Get('families/:familyId/invitations')
  list(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) {
    return this.invitations.list(familyId, user.userId);
  }

  @Public()
  @Get('invitations/:token/preview')
  preview(@Param('token') token: string) {
    return this.invitations.preview(token);
  }

  @Post('invitations/:token/accept')
  accept(@Param('token') token: string, @CurrentUser() user: AuthUser) {
    return this.invitations.accept(token, user.userId);
  }

  @Post('families/:familyId/members/:memberId/approve')
  approve(@Param('familyId') familyId: string, @Param('memberId') memberId: string, @CurrentUser() user: AuthUser) {
    return this.invitations.approve(familyId, user.userId, memberId);
  }

  @Post('families/:familyId/members/:memberId/reject')
  reject(@Param('familyId') familyId: string, @Param('memberId') memberId: string, @CurrentUser() user: AuthUser) {
    return this.invitations.reject(familyId, user.userId, memberId);
  }

  @Post('families/:familyId/invitations/:invitationId/cancel')
  cancel(@Param('familyId') familyId: string, @Param('invitationId') invitationId: string, @CurrentUser() user: AuthUser) {
    return this.invitations.cancel(familyId, user.userId, invitationId);
  }

  @Post('families/:familyId/invitations/:invitationId/resend')
  resend(@Param('familyId') familyId: string, @Param('invitationId') invitationId: string, @CurrentUser() user: AuthUser) {
    return this.invitations.resend(familyId, user.userId, invitationId);
  }
}
