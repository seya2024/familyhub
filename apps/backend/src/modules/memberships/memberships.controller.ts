/**
 * FamilyHub - apps/backend/src/modules/memberships/memberships.controller.ts
 * Purpose: part of the FamilyHub backend/frontend application implementation.
 */
import { Body, Controller, Delete, Get, Param, Patch } from '@nestjs/common';
import { MembershipRole } from '@prisma/client';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import type { AuthUser } from '../../common/auth/current-user.decorator';
import { MembershipsService } from './memberships.service';

@Controller()
/** export class definition. */
export class MembershipsController {
  constructor(private readonly memberships: MembershipsService) {}

  @Get('families/:familyId/members')
  list(@Param('familyId') familyId: string, @CurrentUser() user: AuthUser) {
    return this.memberships.listMembers(familyId, user.userId);
  }

  @Get('me/families')
  myFamilies(@CurrentUser() user: AuthUser) {
    return this.memberships.getMyFamilies(user.userId);
  }

  @Patch('families/:familyId/members/:memberId/role')
  changeRole(
    @Param('familyId') familyId: string,
    @Param('memberId') memberId: string,
    @Body() body: { role: MembershipRole },
    @CurrentUser() user: AuthUser,
  ) {
    return this.memberships.changeRole(familyId, user.userId, memberId, body.role);
  }

  @Delete('families/:familyId/members/:memberId')
  remove(@Param('familyId') familyId: string, @Param('memberId') memberId: string, @CurrentUser() user: AuthUser) {
    return this.memberships.removeMember(familyId, user.userId, memberId);
  }
}
